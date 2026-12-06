// Package config loads and validates the server's configuration from the environment,
// once, in cmd/website's main. Every problem is collected and returned together. The site
// holds no secret: no variable here is a key or a password.
package config

import (
	"errors"
	"fmt"
	"log/slog"
	"net/netip"
	"net/url"
	"os"
	"time"

	"github.com/ostendorf-cloud/govue/analytics"
	"github.com/ostendorf-cloud/govue/clientip"
	"github.com/ostendorf-cloud/govue/envconf"
	"github.com/ostendorf-cloud/govue/logging"
	"github.com/ostendorf-cloud/govue/operator"
)

// Defaults applied to a variable left unset.
const (
	DefaultListenAddr        = ":8080"
	DefaultMetricsListenAddr = ":9090"
	DefaultSiteURL           = "https://more.ostendorf.link"
	DefaultLogLevel          = "info"
	DefaultRateLimitBurst    = 120
	DefaultRateLimitPer      = time.Minute
)

// Config is the server's whole configuration.
type Config struct {
	ListenAddr string
	// MetricsListenAddr serves health, readiness and metrics, never the pages.
	MetricsListenAddr string
	// SiteURL is the public origin. Its host name is the host page views are reported
	// under. The pages and the sitemap carry the origin the build was made with.
	SiteURL  *url.URL
	LogLevel slog.Level

	// TrustedProxies are the TCP peers whose X-Forwarded-For entry clientip trusts.
	TrustedProxies []netip.Prefix

	// RateLimitBurst and RateLimitPer bound how many requests one client address may
	// make in a row before it has to wait.
	RateLimitBurst int
	RateLimitPer   time.Duration

	// AllowPlainHTTP drops the Strict-Transport-Security header, for a plain HTTP
	// development run.
	AllowPlainHTTP bool

	// Umami is the page view counting, read by govue's analytics.LoadConfig
	// (UMAMI_URL, UMAMI_WEBSITE_ID, UMAMI_TIMEOUT, UMAMI_QUEUE_SIZE). The zero value
	// counts nothing.
	Umami analytics.Config

	// Operator is the person the imprint and the privacy page name, read by govue's
	// operator.Load (the OPERATOR_* variables). It has no default: a start without the
	// required values is refused, and so is a placeholder. Its print and its log value are
	// a fixed text, so it never leaks into a log through Config.
	Operator operator.Operator
}

// Load reads every setting through getenv and validates the result. A nil getenv reads
// the process environment.
func Load(getenv func(string) string) (Config, error) {
	if getenv == nil {
		getenv = os.Getenv
	}
	loader := envconf.New(getenv)

	cfg := Config{
		ListenAddr:        loader.String("LISTEN_ADDR", DefaultListenAddr),
		MetricsListenAddr: loader.String("METRICS_ADDR", DefaultMetricsListenAddr),
		SiteURL:           loader.URL("SITE_URL", DefaultSiteURL),
		RateLimitBurst:    loader.Int("RATE_LIMIT_BURST", DefaultRateLimitBurst, 1, 100_000),
		RateLimitPer:      loader.Duration("RATE_LIMIT_PER", DefaultRateLimitPer, time.Second, time.Hour),
		AllowPlainHTTP:    loader.Bool("ALLOW_PLAIN_HTTP", false),
	}

	var problems []error
	fail := func(err error) {
		if err != nil {
			problems = append(problems, err)
		}
	}

	level, err := logging.Level(loader.String("LOG_LEVEL", DefaultLogLevel))
	fail(wrap("LOG_LEVEL", err))
	cfg.LogLevel = level

	prefixes, err := clientip.ParseCIDRs(getenv("TRUSTED_PROXIES"))
	fail(wrap("TRUSTED_PROXIES", err))
	cfg.TrustedProxies = prefixes

	if cfg.MetricsListenAddr == "" {
		fail(wrap("METRICS_ADDR", errors.New("must not be empty, the probes and the metrics live there")))
	}

	// govue's own messages name the variable at fault, so no wrap here.
	umami, err := analytics.LoadConfig(getenv)
	fail(err)
	cfg.Umami = umami

	// The error names each variable and the rule, never a value, so no wrap here.
	op, err := operator.Load(getenv)
	fail(err)
	cfg.Operator = op

	if err := errors.Join(append(problems, loader.Err())...); err != nil {
		return Config{}, err
	}
	return cfg, nil
}

func wrap(name string, err error) error {
	if err == nil {
		return nil
	}
	return fmt.Errorf("config: %s: %w", name, err)
}
