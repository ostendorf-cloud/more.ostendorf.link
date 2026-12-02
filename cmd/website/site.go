package main

import (
	"context"
	"fmt"
	"io/fs"
	"log/slog"
	"net/http"

	"github.com/ostendorf-cloud/govue/analytics"
	"github.com/ostendorf-cloud/govue/clientip"
	"github.com/ostendorf-cloud/govue/favicon"
	"github.com/ostendorf-cloud/govue/frontend"
	"github.com/ostendorf-cloud/govue/language"
	"github.com/ostendorf-cloud/govue/middleware"
	"github.com/ostendorf-cloud/govue/ratelimit"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/config"
	"github.com/ostendorf-cloud/more.ostendorf.link/internal/server"
)

// The site's browser bar colours, the two ends of the theme's --color-bg: light first, dark
// second. govue writes one theme-color tag per mode from them, and a page without an entry in
// themeColorRoutes carries them. contact_test.go compares them with web/src/theme/link.css, so
// a new theme cannot leave them behind.
const (
	themeColorLight = "#cad0e6"
	themeColorDark  = "#030512"
)

// The browser bar colours of the pages whose bars take another ground than the theme: the page
// background of each profile and of the legal pages, light first, dark second. contact_test.go
// compares them with --vt-bg in vtech.css, --dv-bg in dev.css and --lg-bg in legal.css.
var (
	vtechThemeColors = favicon.ThemeColors{Light: "#f3f0fd", Dark: "#07060f"}
	devThemeColors   = favicon.ThemeColors{Light: "#f5f1e8", Dark: "#05070d"}
	legalThemeColors = favicon.ThemeColors{Light: "#f4f4f4", Dark: "#0d0d0d"}
)

// maxRateLimitKeys bounds the client addresses the rate limiter tracks, the bound govue's
// own example applies.
const maxRateLimitKeys = 100_000

// languages are the site's two, German first as the default.
var languages = []string{"de", "en"}

// profileRedirects send the bare language paths to the vtech page of that language. The
// language redirect of govue sends "/" to "/de/" or "/en/", and these entries finish the
// way, because the site has no page at the language root.
func profileRedirects() []frontend.Redirect {
	var redirects []frontend.Redirect
	for _, lang := range languages {
		to := "/" + lang + "/vtech"
		redirects = append(redirects,
			frontend.Redirect{From: "/" + lang, To: to},
			frontend.Redirect{From: "/" + lang + "/", To: to},
		)
	}
	return redirects
}

// themeColorRoutes gives each profile page and each legal page the bar colours of its own
// ground. govue takes the decoded sitemap path as the key and one entry per language.
func themeColorRoutes() map[string]favicon.ThemeColors {
	routes := make(map[string]favicon.ThemeColors)
	for _, lang := range languages {
		routes["/"+lang+"/vtech"] = vtechThemeColors
		routes["/"+lang+"/dev"] = devThemeColors
		routes["/"+lang+"/imprint"] = legalThemeColors
		routes["/"+lang+"/privacy"] = legalThemeColors
	}
	return routes
}

// newServer builds govue's frontend server from the build and cfg, and the public handler
// that adds the VCF download in front of it. It counts page views when Umami is configured.
func newServer(cfg config.Config, build fs.FS, logger *slog.Logger, umamiHTTP *http.Client) (*frontend.Server, http.Handler, error) {
	resolver := clientip.NewResolver(cfg.TrustedProxies)

	security := middleware.DefaultSecurity()
	if cfg.AllowPlainHTTP {
		// A browser that reached this service over plain HTTP must never be told to
		// upgrade every future visit to HTTPS.
		security.HSTS = 0
	}

	rateLimit, err := middleware.NewRateLimit(middleware.RateLimitConfig{
		Limiter:  ratelimit.New(cfg.RateLimitBurst, cfg.RateLimitPer, maxRateLimitKeys),
		ClientIP: resolver,
	})
	if err != nil {
		return nil, nil, fmt.Errorf("rate limit: %w", err)
	}

	// The whole client address is never sent: FullIP stays off, so govue masks it.
	// frontend registers the drop counter and closes the client.
	views, err := analytics.New(cfg.Umami, analytics.Options{
		Hostname:   cfg.SiteURL.Hostname(),
		Logger:     logger,
		HTTPClient: umamiHTTP,
		ClientIP:   resolver,
	})
	if err != nil {
		return nil, nil, fmt.Errorf("analytics: %w", err)
	}
	logger.Info("page view counting", "enabled", views.Enabled())
	if views.Enabled() && len(cfg.TrustedProxies) == 0 {
		logger.Warn("page view counting is on but TRUSTED_PROXIES is empty: behind a proxy no view is counted")
	}

	s, err := frontend.New(frontend.Config{
		Build:          build,
		Language:       language.Config{Languages: languages, Default: languages[0]},
		ThemeColor:     themeColorLight,
		ThemeColorDark: themeColorDark,
		// ThemeColorRoutes: the bars of the profile and legal pages.
		ThemeColorRoutes: themeColorRoutes(),
		Redirects:        profileRedirects(),
		Security:         &security,
		ClientIP:         resolver,
		Analytics:        views,
		RateLimit:        rateLimit,
		Logger:           logger,
	})
	if err != nil {
		// Nothing was served, so nothing is queued.
		_ = views.Close(context.Background())
		return nil, nil, err
	}

	download, err := vcfHandler()
	if err != nil {
		_ = s.Close(context.Background())
		return nil, nil, err
	}
	handler, err := server.Handler(server.Config{
		Frontend:  s,
		VCF:       download,
		Logger:    logger,
		Security:  security,
		ClientIP:  resolver,
		RateLimit: rateLimit,
	})
	if err != nil {
		_ = s.Close(context.Background())
		return nil, nil, err
	}
	return s, handler, nil
}
