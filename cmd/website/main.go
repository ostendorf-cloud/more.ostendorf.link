// Command website serves more.ostendorf.link: the embedded Vite build with the prerendered
// pages, through govue's frontend package, and the contact download at /contact.vcf, on
// its public listener, and /healthz, /readyz and /metrics on a second, administrative
// listener. It holds no secret and serves no API.
package main

import (
	"context"
	"fmt"
	"os"
	"os/signal"
	"syscall"

	"github.com/ostendorf-cloud/govue/logging"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/config"
	"github.com/ostendorf-cloud/more.ostendorf.link/internal/embedfs"
	"github.com/ostendorf-cloud/more.ostendorf.link/internal/server"
)

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load(os.Getenv)
	if err != nil {
		return err
	}
	logger := logging.New(os.Stdout, cfg.LogLevel)

	build, err := embedfs.Subtree(distFS, "dist")
	if err != nil {
		return fmt.Errorf("frontend: %w", err)
	}
	s, handler, err := newServer(cfg, build, logger, nil)
	if err != nil {
		return err
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	// Run drains readiness before shutdown and sends the queued page views once both
	// listeners stopped.
	return server.Run(ctx, s, handler, logger, cfg.ListenAddr, cfg.AdminListenAddr)
}
