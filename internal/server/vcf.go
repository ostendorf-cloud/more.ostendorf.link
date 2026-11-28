package server

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
)

// VCFContentType is the media type of a vCard 3.0 file (RFC 2426).
const VCFContentType = "text/vcard; charset=utf-8"

// VCFHandler serves body as a download called filename. The body is the file
// as vcf.Encode wrote it.
func VCFHandler(body []byte, filename string) (http.Handler, error) {
	if len(body) == 0 {
		return nil, errors.New("vcf handler: the body is empty")
	}
	if err := checkFilename(filename); err != nil {
		return nil, fmt.Errorf("vcf handler: %w", err)
	}
	disposition := `attachment; filename="` + filename + `"`
	length := strconv.Itoa(len(body))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			w.Header().Set("Allow", "GET, HEAD")
			http.Error(w, http.StatusText(http.StatusMethodNotAllowed), http.StatusMethodNotAllowed)
			return
		}
		h := w.Header()
		h.Set("Content-Type", VCFContentType)
		h.Set("Content-Disposition", disposition)
		h.Set("Content-Length", length)
		h.Set("Cache-Control", "public, max-age=3600")
		w.WriteHeader(http.StatusOK)
		if r.Method == http.MethodGet {
			_, _ = w.Write(body) // a write error means the client left, nothing to do
		}
	}), nil
}

// checkFilename accepts a plain ASCII file name ending in .vcf, so the header needs no
// quoting or RFC 5987 encoding.
func checkFilename(name string) error {
	if !strings.HasSuffix(name, ".vcf") || len(name) == len(".vcf") {
		return fmt.Errorf("file name %q must end in .vcf and have a stem", name)
	}
	for _, r := range name {
		ok := r >= 'a' && r <= 'z' || r >= 'A' && r <= 'Z' || r >= '0' && r <= '9' || r == '-' || r == '_' || r == '.'
		if !ok {
			return fmt.Errorf("file name %q may hold letters, digits, dash, underscore and dot only", name)
		}
	}
	return nil
}
