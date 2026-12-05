# more.ostendorf.link

The link page of Simon Ostendorf with a download of the contact data.

## What it does

A Go service serves a Vue 3 single page application built on the organisation's own `govue`
framework. Two profile pages list the links, one for event technology and one for development.
Each has its own look and links to the other one. Each link has an icon and a handle line. A button
downloads a VCF 3.0 contact card with name, phone, email and website. The site has its own imprint
and privacy pages in German and English, light and dark mode, and a footer on every page.

| Route | Page |
| --- | --- |
| `/de/vtech`, `/en/vtech` | Event technology |
| `/de/dev`, `/en/dev` | Development |
| `/`, `/de`, `/en` | Redirect to the event technology page of the language |

The design and its open questions are in `docs/concepts/link-page.md` and
`docs/adr/0001-serve-the-link-page-and-vcf-from-one-go-binary.md`.

## Install

```sh
task setup
```

Installs the pinned toolchain (Go, Node, pnpm and the lint and release tooling) through `mise`.

## Use

```sh
task web:build   # builds the SPA into cmd/website/dist
task prerender   # renders every page to static HTML and checks the legal pages
task build       # compiles the website binary into bin/website
bin/website      # needs the OPERATOR_* variables, see Configuration
```

The public listener answers on `:8080`. The contact card is `GET /contact.vcf`, served as
`text/vcard` with the file name `simon-ostendorf.vcf`. `/healthz`, `/readyz` and `/metrics` answer
on a second, administrative listener at `:8081`, never on the public one. Plain HTTP on a local
run needs `ALLOW_PLAIN_HTTP=true`, which drops the HSTS header.

## Configuration

`.env.example` lists the variables. None is a secret. The five required `OPERATOR_*` variables
have no default: the server refuses to start without them.

| Variable | Purpose | Default |
| --- | --- | --- |
| `OPERATOR_NAME` | Required. Name of the operator, named in the imprint and the privacy page | none |
| `OPERATOR_STREET` | Required. Street and number | none |
| `OPERATOR_POSTAL_CODE` | Required. Postal code | none |
| `OPERATOR_CITY` | Required. City | none |
| `OPERATOR_EMAIL` | Required. Contact email, also on the contact card and the development profile | none |
| `OPERATOR_COUNTRY` | Country. The line is left out when empty | empty |
| `OPERATOR_PHONE` | Phone number in international form such as `+49 30 0000000`. Without it the page has no phone and WhatsApp link and the contact card no phone | empty |
| `OPERATOR_REPRESENTATIVE` | Who represents the operator | empty |
| `OPERATOR_REGISTER` | Register entry | empty |
| `OPERATOR_VAT_ID` | VAT ID | empty |
| `OPERATOR_CONTENT_RESPONSIBLE` | Person responsible for the content | empty |
| `OPERATOR_DATA_PROTECTION` | Data protection contact, when it differs from the email | empty |
| `LISTEN_ADDR` | Address of the public listener | `:8080` |
| `ADMIN_ADDR` | Address of the admin listener | `:8081` |
| `SITE_URL` | Public origin for canonical links, `robots.txt` and the sitemap | `https://more.ostendorf.link` |
| `LOG_LEVEL` | `debug`, `info`, `warn` or `error` | `info` |
| `RATE_LIMIT_BURST` | Requests a client may burst | `120` |
| `RATE_LIMIT_PER` | Window of the rate limit | `1m` |
| `ALLOW_PLAIN_HTTP` | Drops the HSTS header for a local run | `false` |
| `TRUSTED_PROXIES` | CIDRs of the proxies in front, whose `X-Forwarded-For` is believed | empty |
| `UMAMI_URL` | Base URL of Umami, with `UMAMI_WEBSITE_ID` turns on server side counting | empty |
| `UMAMI_WEBSITE_ID` | Website UUID in Umami, both or neither | empty |

The operator values are public page content. The server refuses a missing required value and a
placeholder such as `TODO` or `[City]` when it starts, and the error names the variable and the
rule, never the value. A local run needs them too: copy `.env.example` to `.env` and replace the
example values. The chart takes them as the `operator` block of its values.

## Container

```sh
docker compose up --build
```

Builds the multi-stage `Dockerfile` (frontend, static Go binary, then a non-root distroless
runtime stage) and serves the page at `http://localhost:8080`. `docker-compose.yaml` is for local
development only. See `charts/more-ostendorf-link/README.md` for a cluster installation.

`scripts/smoke-test-image.sh <image-ref>` starts a built image and asserts the admin and the
public listener, the profile pages, the contact card headers and the redirects. The
`docker-build` job in `.github/workflows/checks.yaml` runs it on `linux/amd64` and `linux/arm64`.

## Development

```sh
task setup
task check
```

`task check` runs every lint, build and test target one after another. `task --list` shows them
individually. `task build` and `task test:go` build the frontend first. A bare
`go build ./cmd/website` on a fresh checkout fails, because `dist/` is empty.

Releases are driven by [release-me](https://github.com/ostendorf-cloud/release-me). Conventional
Commits decide the version, and merging the release pull request it maintains cuts the release.
`CHANGELOG.md` is generated, never hand edited.

## License

Proprietary, all rights reserved. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
