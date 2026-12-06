package server

import (
	"net/http"

	"github.com/ostendorf-cloud/govue/metrics"
)

// downloadsName follows the scheme <app>_<noun>_<verb>_total with the repository name as the
// app prefix.
const downloadsName = "more_ostendorf_link_vcf_downloads_total"

// NewDownloadCounter registers the contact card counter into registry and returns the function
// that adds one to it. It panics on a name that is registered twice, like govue's helpers do.
func NewDownloadCounter(registry *metrics.Registry) func() {
	return metrics.NewCounter(registry, downloadsName, "Contact cards served.")
}

// counted calls onServed after a GET that the handler answered with 200. HEAD, the 405 of
// another method and a handler that fails count nothing. A nil onServed returns next.
func counted(next http.Handler, onServed func()) http.Handler {
	if onServed == nil {
		return next
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		rec := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(rec, r)
		if r.Method == http.MethodGet && rec.status == http.StatusOK {
			onServed()
		}
	})
}

// statusRecorder keeps the status code the wrapped handler wrote.
type statusRecorder struct {
	http.ResponseWriter
	status int
}

// WriteHeader records status before it passes it on.
func (s *statusRecorder) WriteHeader(status int) {
	s.status = status
	s.ResponseWriter.WriteHeader(status)
}

// Unwrap lets http.ResponseController reach the real writer.
func (s *statusRecorder) Unwrap() http.ResponseWriter { return s.ResponseWriter }
