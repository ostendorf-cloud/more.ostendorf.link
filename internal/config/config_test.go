package config_test

import (
	"testing"
	"time"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/config"
)

func env(values map[string]string) func(string) string {
	return func(key string) string { return values[key] }
}

// validUmamiWebsiteID is the lowercase UUID shape Umami names a website by.
const validUmamiWebsiteID = "0f1e2d3c-4b5a-4968-8776-655443322110"

func TestLoad_Defaults(t *testing.T) {
	t.Parallel()

	cfg, err := config.Load(env(nil))
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.ListenAddr != config.DefaultListenAddr || cfg.AdminListenAddr != config.DefaultAdminListenAddr {
		t.Errorf("listeners = %q and %q", cfg.ListenAddr, cfg.AdminListenAddr)
	}
	if cfg.SiteURL.String() != config.DefaultSiteURL {
		t.Errorf("SiteURL = %v, want %s", cfg.SiteURL, config.DefaultSiteURL)
	}
	if cfg.RateLimitBurst != config.DefaultRateLimitBurst || cfg.RateLimitPer != config.DefaultRateLimitPer {
		t.Errorf("rate limit = %d per %v", cfg.RateLimitBurst, cfg.RateLimitPer)
	}
	if cfg.Umami.Enabled() {
		t.Error("Umami is enabled by default")
	}
}

func TestLoad_Umami(t *testing.T) {
	t.Parallel()

	cfg, err := config.Load(env(map[string]string{
		"UMAMI_URL":        "http://umami.umami.svc.cluster.local/",
		"UMAMI_WEBSITE_ID": validUmamiWebsiteID,
		"UMAMI_TIMEOUT":    "2s",
	}))
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if !cfg.Umami.Enabled() || cfg.Umami.WebsiteID != validUmamiWebsiteID || cfg.Umami.Timeout != 2*time.Second {
		t.Errorf("Umami = %+v", cfg.Umami)
	}
}

func TestLoad_Invalid(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name   string
		values map[string]string
	}{
		{"umami url alone", map[string]string{"UMAMI_URL": "http://umami"}},
		{"umami id alone", map[string]string{"UMAMI_WEBSITE_ID": validUmamiWebsiteID}},
		{"unknown log level", map[string]string{"LOG_LEVEL": "loud"}},
		{"trusted proxy that is no prefix", map[string]string{"TRUSTED_PROXIES": "proxy"}},
		{"rate limit burst of zero", map[string]string{"RATE_LIMIT_BURST": "0"}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			if _, err := config.Load(env(tt.values)); err == nil {
				t.Errorf("Load(%v) error = nil, want an error", tt.values)
			}
		})
	}
}
