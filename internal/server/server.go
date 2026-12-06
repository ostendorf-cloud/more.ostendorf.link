// Package server adds the VCF download to govue's frontend server. The frontend handler
// keeps every page, asset and redirect. This package puts one route in front of it and
// runs both listeners the way frontend.Server.Run does.
package server

import (
	"context"
	"errors"
	"log/slog"
	"net/http"

	"github.com/ostendorf-cloud/govue/clientip"
	"github.com/ostendorf-cloud/govue/frontend"
	"github.com/ostendorf-cloud/govue/health"
	"github.com/ostendorf-cloud/govue/httpserver"
	"github.com/ostendorf-cloud/govue/middleware"
)

// VCFPath is the route of the contact download.
const VCFPath = "/contact.vcf"

// Frontend is the part of govue's frontend.Server this package uses.
type Frontend interface {
	Handler() http.Handler
	MetricsHandler() http.Handler
	Health() *health.Registry
	Close(ctx context.Context) error
}

// Config assembles the public handler.
type Config struct {
	Frontend Frontend
	// VCF answers GET VCFPath.
	VCF    http.Handler
	Logger *slog.Logger
	// Security is the header middleware of the download. Pages keep the frontend's own.
	Security middleware.Security
	ClientIP *clientip.Resolver
	// RateLimit is applied to the download. Nil applies none.
	RateLimit *middleware.RateLimit
	// OnDownload is called after a served GET of the contact card. Nil counts nothing.
	OnDownload func()
}

// Handler returns the public handler: VCFPath answers from cfg.VCF behind the same kind of
// chain the pages have, every other request goes to the frontend unchanged.
func Handler(cfg Config) (http.Handler, error) {
	if cfg.Frontend == nil || cfg.VCF == nil || cfg.Logger == nil {
		return nil, errors.New("server: Frontend, VCF and Logger are required")
	}
	route := func(h http.Handler) http.Handler { return h }
	if cfg.RateLimit != nil {
		route = cfg.RateLimit.Middleware
	}
	accessLog := middleware.AccessLog{ClientIP: cfg.ClientIP}

	// The mux sets r.Pattern before the chain runs, so the access log names the route.
	download := middleware.Chain(route(counted(cfg.VCF, cfg.OnDownload)),
		middleware.Recover(cfg.Logger),
		middleware.RequestID(cfg.Logger),
		cfg.Security.Middleware,
		accessLog.Middleware,
	)
	mux := http.NewServeMux()
	// No method in the pattern: the handler answers 405 with Allow for anything but GET and HEAD.
	mux.Handle(VCFPath, download)
	mux.Handle("/", cfg.Frontend.Handler())
	return mux, nil
}

// Run serves handler on addr and the frontend's metrics handler on metricsAddr until ctx is
// cancelled. It fails readiness before the drain delay and sends the queued page views
// once both listeners stopped, as frontend.Server.Run does.
func Run(ctx context.Context, f Frontend, handler http.Handler, logger *slog.Logger, addr, metricsAddr string) error {
	if metricsAddr == "" {
		return errors.New("server: the metrics address is required, the probes and the metrics live there")
	}
	err := httpserver.RunMetrics(ctx, httpserver.Config{
		Addr:           addr,
		Handler:        handler,
		Logger:         logger,
		BeforeShutdown: f.Health().Drain,
	}, httpserver.MetricsConfig{
		Addr:    metricsAddr,
		Handler: f.MetricsHandler(),
	})
	closeCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), frontend.AnalyticsCloseTimeout)
	defer cancel()
	return errors.Join(err, f.Close(closeCtx))
}

var _ Frontend = (*frontend.Server)(nil)
