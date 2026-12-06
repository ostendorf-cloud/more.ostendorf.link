package config_test

import (
	"errors"
	"fmt"
	"maps"
	"strings"
	"testing"
	"time"

	"github.com/ostendorf-cloud/govue/operator"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/config"
)

// fixtureOperator is a made up operator on a reserved domain. No test names a real one.
func fixtureOperator() map[string]string {
	return map[string]string{
		"OPERATOR_NAME":        "Erika Example",
		"OPERATOR_STREET":      "Example Street 1",
		"OPERATOR_POSTAL_CODE": "12345",
		"OPERATOR_CITY":        "Example City",
		"OPERATOR_EMAIL":       "contact@example.org",
	}
}

// env builds a getenv over the fixture operator plus values. A value overrides the fixture.
func env(values map[string]string) func(string) string {
	merged := fixtureOperator()
	maps.Copy(merged, values)
	return func(key string) string { return merged[key] }
}

// validUmamiWebsiteID is the lowercase UUID shape Umami names a website by.
const validUmamiWebsiteID = "0f1e2d3c-4b5a-4968-8776-655443322110"

func TestLoad_Defaults(t *testing.T) {
	t.Parallel()

	cfg, err := config.Load(env(nil))
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.ListenAddr != config.DefaultListenAddr || cfg.MetricsListenAddr != config.DefaultMetricsListenAddr {
		t.Errorf("listeners = %q and %q", cfg.ListenAddr, cfg.MetricsListenAddr)
	}
	if cfg.MetricsListenAddr != ":9090" {
		t.Errorf("default metrics listener = %q, want :9090", cfg.MetricsListenAddr)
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

func TestLoad_ListenAddresses(t *testing.T) {
	t.Parallel()

	cfg, err := config.Load(env(map[string]string{
		"ADDR":         ":7000",
		"METRICS_ADDR": ":7001",
		// The old name is no alias: it must change nothing.
		"LISTEN_ADDR": ":7002",
	}))
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.ListenAddr != ":7000" || cfg.MetricsListenAddr != ":7001" {
		t.Errorf("listeners = %q and %q, want :7000 and :7001", cfg.ListenAddr, cfg.MetricsListenAddr)
	}

	cfg, err = config.Load(env(map[string]string{"LISTEN_ADDR": ":7002"}))
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.ListenAddr != config.DefaultListenAddr {
		t.Errorf("ListenAddr = %q, want the default: LISTEN_ADDR is no longer read", cfg.ListenAddr)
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

func TestLoad_Operator(t *testing.T) {
	t.Parallel()

	cfg, err := config.Load(env(map[string]string{
		"OPERATOR_COUNTRY": "Exampleland",
		"OPERATOR_PHONE":   "+00 000 0000000",
		"OPERATOR_VAT_ID":  "  XX000000000  ",
	}))
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	want := operator.Operator{
		Name:       "Erika Example",
		Street:     "Example Street 1",
		PostalCode: "12345",
		City:       "Example City",
		Email:      "contact@example.org",
		Country:    "Exampleland",
		Phone:      "+00 000 0000000",
		VATID:      "XX000000000",
	}
	if cfg.Operator != want {
		t.Error("Operator does not carry the values of the environment")
	}
}

func TestLoad_OperatorRefused(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name    string
		values  map[string]string
		wantVar string
		wantErr error
	}{
		{"missing name", map[string]string{"OPERATOR_NAME": ""}, "OPERATOR_NAME", operator.ErrRequired},
		{"missing street", map[string]string{"OPERATOR_STREET": ""}, "OPERATOR_STREET", operator.ErrRequired},
		{"missing postal code", map[string]string{"OPERATOR_POSTAL_CODE": ""}, "OPERATOR_POSTAL_CODE", operator.ErrRequired},
		{"missing city", map[string]string{"OPERATOR_CITY": ""}, "OPERATOR_CITY", operator.ErrRequired},
		{"missing email", map[string]string{"OPERATOR_EMAIL": ""}, "OPERATOR_EMAIL", operator.ErrRequired},
		{"blank name", map[string]string{"OPERATOR_NAME": "   "}, "OPERATOR_NAME", operator.ErrRequired},
		{"bracketed placeholder", map[string]string{"OPERATOR_STREET": "[Street]"}, "OPERATOR_STREET", operator.ErrPlaceholder},
		{"todo placeholder", map[string]string{"OPERATOR_CITY": "TODO"}, "OPERATOR_CITY", operator.ErrPlaceholder},
		{"placeholder in an optional value", map[string]string{"OPERATOR_PHONE": "changeme"}, "OPERATOR_PHONE", operator.ErrPlaceholder},
		{"email without an at sign", map[string]string{"OPERATOR_EMAIL": "example.org"}, "OPERATOR_EMAIL", operator.ErrInvalidEmail},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			_, err := config.Load(env(tt.values))
			if !errors.Is(err, tt.wantErr) {
				t.Fatalf("Load() error = %v, want %v", err, tt.wantErr)
			}
			var fieldErr *operator.FieldError
			if !errors.As(err, &fieldErr) || fieldErr.Variable != tt.wantVar {
				t.Errorf("Load() error names %+v, want the variable %s", fieldErr, tt.wantVar)
			}
		})
	}
}

func TestLoad_OperatorUnset(t *testing.T) {
	t.Parallel()

	_, err := config.Load(func(string) string { return "" })
	if err == nil {
		t.Fatal("Load() error = nil, want a refusal without any operator value")
	}
	// One error carries every required variable. govue's FieldError names the variable, so
	// the check reads the typed errors and not the text.
	named := map[string]bool{}
	var walk func(error)
	walk = func(e error) {
		var fieldErr *operator.FieldError
		if errors.As(e, &fieldErr) {
			named[fieldErr.Variable] = true
		}
		if joined, ok := e.(interface{ Unwrap() []error }); ok {
			for _, inner := range joined.Unwrap() {
				walk(inner)
			}
		} else if inner := errors.Unwrap(e); inner != nil {
			walk(inner)
		}
	}
	walk(err)
	for _, name := range []string{
		"OPERATOR_NAME", "OPERATOR_STREET", "OPERATOR_POSTAL_CODE", "OPERATOR_CITY", "OPERATOR_EMAIL",
	} {
		if !named[name] {
			t.Errorf("the error does not name %s", name)
		}
	}
}

func TestLoad_OperatorErrorHoldsNoValue(t *testing.T) {
	t.Parallel()

	// A value that breaks a rule must never come back in the error text.
	const secretLooking = "[Street Of Nowhere]"
	_, err := config.Load(env(map[string]string{"OPERATOR_STREET": secretLooking}))
	if err == nil {
		t.Fatal("Load() error = nil, want a refusal")
	}
	if strings.Contains(err.Error(), "Nowhere") {
		t.Errorf("the error quotes a value: %v", err)
	}
}

func TestLoad_OperatorPrintsRedacted(t *testing.T) {
	t.Parallel()

	cfg, err := config.Load(env(nil))
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	for _, printed := range []string{cfg.Operator.String(), fmt.Sprintf("%+v", cfg.Operator), fmt.Sprintf("%v", cfg)} {
		if strings.Contains(printed, "Example") || strings.Contains(printed, "example.org") {
			t.Errorf("a print of the operator shows a value: %q", printed)
		}
	}
}
