# 0001 Serve the link page and the VCF from one Go binary

- Status: proposed
- Date: 2026-11-28
- Concept: [Link page](../concepts/link-page.md)

## Context

- The page is two link groups and one contact download. Nothing on it changes per visitor.
- The download needs `Content-Type: text/vcard` and `Content-Disposition: attachment`.
- Every site needs own legal pages, language redirects, light and dark mode and a footer.
- govue provides a `frontend` server for prerendered pages, with admin, health and metrics.
- The sibling sites run one image per service in a Helm chart on the same cluster.

## Decision

The site is one Go binary on the govue `frontend` package that also serves `GET /contact.vcf`.

- An outer mux sends `GET /contact.vcf` to the VCF handler and everything else to govue.
- The VCF handler runs in the same request chain as the pages: recover, request id, security
  headers and access log.
- The binary runs the admin listener itself, in the same way `Server.Run` does.
- The VCF text comes from `internal/vcf`, a pure package tested on its own.
- The Vue pages are prerendered at build time and embedded into the binary.

## Consequences

- Good: one image, one chart and one pipeline for the whole site.
- Good: the VCF headers are plain Go code and are covered by tests.
- Good: the site writes no routing, theme or legal shell of its own.
- Bad: the binary repeats the run loop of `Server.Run` to add its own handler.
- Bad: a change in that loop in govue needs a matching change here.
- Bad: the site follows govue v0.12.0, not the older version of the sibling sites.

## Alternatives considered

- Static files behind nginx: no per route headers without a second config to maintain.
- A VCF file generated at build time: the server still needs a rule for the headers.
- A second API image as in the sibling API site: doubles image, chart and CI for one route.
- The hand written webapp of ostendorf.dev: builds what govue already provides.
