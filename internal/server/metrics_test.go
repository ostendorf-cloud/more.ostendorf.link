package server_test

import (
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ostendorf-cloud/govue/metrics"
	"github.com/ostendorf-cloud/govue/middleware"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/server"
)

const downloadsSeries = "more_ostendorf_link_vcf_downloads_total"

// scrape returns the value of the downloads series from the metrics handler of registry.
func scrape(t *testing.T, registry *metrics.Registry) string {
	t.Helper()
	rec := httptest.NewRecorder()
	metrics.Handler(registry).ServeHTTP(rec, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/metrics", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("scrape status = %d", rec.Code)
	}
	for line := range strings.SplitSeq(rec.Body.String(), "\n") {
		if value, ok := strings.CutPrefix(line, downloadsSeries+" "); ok {
			return value
		}
	}
	t.Fatalf("scrape has no %s series:\n%s", downloadsSeries, rec.Body.String())
	return ""
}

func TestHandler_CountsServedDownloads(t *testing.T) {
	t.Parallel()

	registry := metrics.NewRegistry()
	vcfHandler, err := server.VCFHandler(card(t), "simon-ostendorf.vcf")
	if err != nil {
		t.Fatalf("VCFHandler() error = %v", err)
	}
	h, err := server.Handler(server.Config{
		Frontend:   fakeFrontend{},
		VCF:        vcfHandler,
		Logger:     slog.New(slog.DiscardHandler),
		Security:   middleware.DefaultSecurity(),
		OnDownload: server.NewDownloadCounter(registry),
	})
	if err != nil {
		t.Fatalf("Handler() error = %v", err)
	}

	if got := scrape(t, registry); got != "0" {
		t.Fatalf("before a download the counter = %s, want 0", got)
	}
	do(t, h, http.MethodGet, "/contact.vcf")
	if got := scrape(t, registry); got != "1" {
		t.Errorf("after a GET the counter = %s, want 1", got)
	}
	do(t, h, http.MethodHead, "/contact.vcf")
	do(t, h, http.MethodPost, "/contact.vcf")
	do(t, h, http.MethodGet, "/de/")
	if got := scrape(t, registry); got != "1" {
		t.Errorf("after HEAD, POST and a page the counter = %s, want 1", got)
	}
	do(t, h, http.MethodGet, "/contact.vcf")
	if got := scrape(t, registry); got != "2" {
		t.Errorf("after a second GET the counter = %s, want 2", got)
	}
}
