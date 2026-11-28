package server_test

import (
	"context"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"

	"github.com/ostendorf-cloud/govue/health"
	"github.com/ostendorf-cloud/govue/middleware"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/server"
	"github.com/ostendorf-cloud/more.ostendorf.link/internal/vcf"
)

// fakeFrontend answers every page request with a marker, so a test sees which handler ran.
type fakeFrontend struct{}

func (fakeFrontend) Handler() http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = io.WriteString(w, "page "+r.URL.Path)
	})
}
func (fakeFrontend) AdminHandler() http.Handler  { return http.NotFoundHandler() }
func (fakeFrontend) Health() *health.Registry    { return health.New() }
func (fakeFrontend) Close(context.Context) error { return nil }

func card(t *testing.T) []byte {
	t.Helper()
	body, err := vcf.Encode(vcf.Contact{
		Given: "Simon", Family: "Ostendorf", Phone: "+49 1573 0971784",
		Email: "simon@ostendorf.dev", URL: "https://ostendorf.dev",
	})
	if err != nil {
		t.Fatalf("Encode() error = %v", err)
	}
	return body
}

func handler(t *testing.T) http.Handler {
	t.Helper()
	vcfHandler, err := server.VCFHandler(card(t), "simon-ostendorf.vcf")
	if err != nil {
		t.Fatalf("VCFHandler() error = %v", err)
	}
	h, err := server.Handler(server.Config{
		Frontend: fakeFrontend{},
		VCF:      vcfHandler,
		Logger:   slog.New(slog.DiscardHandler),
		Security: middleware.DefaultSecurity(),
	})
	if err != nil {
		t.Fatalf("Handler() error = %v", err)
	}
	return h
}

func do(t *testing.T, h http.Handler, method, target string) *httptest.ResponseRecorder {
	t.Helper()
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequestWithContext(t.Context(), method, target, nil))
	return rec
}

func TestHandler_Download(t *testing.T) {
	t.Parallel()

	rec := do(t, handler(t), http.MethodGet, "/contact.vcf")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	want := map[string]string{
		"Content-Type":           "text/vcard; charset=utf-8",
		"Content-Disposition":    `attachment; filename="simon-ostendorf.vcf"`,
		"X-Content-Type-Options": "nosniff",
	}
	for name, value := range want {
		if got := rec.Header().Get(name); got != value {
			t.Errorf("%s = %q, want %q", name, got, value)
		}
	}
	if rec.Header().Get("X-Request-Id") == "" {
		t.Error("the download carries no request id")
	}
	body := rec.Body.String()
	if !strings.HasPrefix(body, "BEGIN:VCARD\r\nVERSION:3.0\r\n") || !strings.HasSuffix(body, "END:VCARD\r\n") {
		t.Errorf("body is not a vCard 3.0 file: %q", body)
	}
	if got := rec.Header().Get("Content-Length"); got != strconv.Itoa(len(body)) {
		t.Errorf("Content-Length = %s, body has %d octets", got, len(body))
	}
}

func TestHandler_Head(t *testing.T) {
	t.Parallel()

	rec := do(t, handler(t), http.MethodHead, "/contact.vcf")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	if got := rec.Header().Get("Content-Type"); got != "text/vcard; charset=utf-8" {
		t.Errorf("Content-Type = %q", got)
	}
	if rec.Body.Len() != 0 {
		t.Errorf("HEAD answered a body of %d octets", rec.Body.Len())
	}
}

func TestHandler_OtherMethods(t *testing.T) {
	t.Parallel()

	rec := do(t, handler(t), http.MethodPost, "/contact.vcf")
	if rec.Code != http.StatusMethodNotAllowed {
		t.Errorf("status = %d, want 405", rec.Code)
	}
	if got := rec.Header().Get("Allow"); got != "GET, HEAD" {
		t.Errorf("Allow = %q, want %q", got, "GET, HEAD")
	}
	if strings.Contains(rec.Body.String(), "VCARD") {
		t.Error("POST was served the file")
	}
}

func TestHandler_PagesGoToTheFrontend(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name string
		path string
	}{
		{"root", "/"},
		{"page", "/de/"},
		{"legal alias", "/impressum"},
		{"the download path with a slash", "/contact.vcf/"},
		{"another file name", "/contact.vcard"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			rec := do(t, handler(t), http.MethodGet, tt.path)
			if want := "page " + tt.path; rec.Body.String() != want {
				t.Errorf("body = %q, want %q", rec.Body.String(), want)
			}
		})
	}
}

func TestHandler_RequiresItsParts(t *testing.T) {
	t.Parallel()

	if _, err := server.Handler(server.Config{}); err == nil {
		t.Error("Handler() accepted an empty configuration")
	}
}

func TestVCFHandler_Invalid(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		body     []byte
		filename string
	}{
		{"empty body", nil, "simon-ostendorf.vcf"},
		{"no extension", []byte("x"), "simon-ostendorf"},
		{"only the extension", []byte("x"), ".vcf"},
		{"quote in the name", []byte("x"), `a"b.vcf`},
		{"line feed in the name", []byte("x"), "a\nb.vcf"},
		{"path in the name", []byte("x"), "../a.vcf"},
		{"non ASCII name", []byte("x"), "über.vcf"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			if _, err := server.VCFHandler(tt.body, tt.filename); err == nil {
				t.Errorf("VCFHandler(%q) accepted the input", tt.filename)
			}
		})
	}
}
