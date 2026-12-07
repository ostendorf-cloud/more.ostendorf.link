# more.ostendorf.link

The link page of Simon Ostendorf: two profile pages, event technology and development, each with
its own look, and a download of the contact data as a VCF 3.0 file.

The global baseline already applies here and is not repeated below. The design is in
`docs/concepts/link-page.md` and ADR 0001 in `docs/adr`, both with open questions for the owner.

## Layout

- `cmd/website` wires the service: config, construction and shutdown. `embed.go` embeds `dist/`,
  the built SPA and the prerendered pages, written by `task web:build` and `task prerender`.
  `contact.go` builds the VCF contact from the operator name and phone and the brand's email
  and website. `site.go` writes the operator into every
  page. `build_test.go` reads the real built output.
- `internal/server` builds the handler. An outer mux serves `GET /contact.vcf` and passes the
  rest to govue's `frontend` package, which also registers the legal routes and the metrics listener.
- `internal/vcf` encodes a contact as a VCF 3.0 file. `internal/config` loads and validates the
  environment once, aggregated into one error. `internal/embedfs` fails the start when the built
  frontend is missing.
- `web/` is the Vue SPA on govue's Vue package, a pnpm git dependency.
  `web/src/data/links.ts` is the link list. `web/src/legal` holds the legal texts in both
  languages and `operator.ts` reads the operator from the page, it holds no fact.
  `web/src/theme/link.css` is generated.
- `charts/more-ostendorf-link` is the Helm chart. `Dockerfile` and `docker-compose.yaml` build
  and run the one binary. `scripts/smoke-test-image.sh` starts a built image and asserts the
  public and the metrics listener, and the `docker-build` job runs it.

## A build needs the frontend first

`cmd/website` cannot compile against an empty `dist/`, because `go:embed` fails on a pattern
without a file. `dist/` is gitignored. `task build` and `task test:go` declare the frontend as a
dependency. A bare `go build ./cmd/website` fails on a fresh checkout.

## The operator comes from the deployment

No operator fact is written in the repository: not the name, the address, the phone number, the
email or the VAT ID. Not in source, tests, docs or the README either. Tests use fixture values
such as `example.org`. The brand name of the site is no operator fact. It stays in the page
title and the VCF file name.

- govue's `operator.Load` reads the `OPERATOR_*` variables in `internal/config`. `site.go` writes
  the result into a meta tag of every page, `web/src/legal/operator.ts` reads it back. The legal
  pages, the profile links and the VCF share that one operator.
- The four legal pages also name the operator in their HTML, without JavaScript. The prerender
  has no `document`, so `resolveOperator()` returns `'tokens'` and the legal text writes govue's
  `__GOVUE_OPERATOR_<NAME>__` tokens as text. An optional part sits in `OptionalLine`, between
  the begin and end token of its field. `fillOperator` in `site.go` calls `Operator.Fill` on
  exactly those four files at start, after `injectOperator`. `Fill` refuses a page without a
  token, so the list in `operatorPages()` must equal the pages the prerender writes tokens into.
- A token is text only, never in an attribute, a script or a style. So the email and phone
  links of `OperatorContact.vue` exist in the browser only, the prerendered page shows plain
  text. The section "responsible for the content" has no "or else" in a token, so
  `fillOperator` sets `contentResponsibleFallback` as the value when none is set, and
  `contentResponsibleText` in `operator.ts` builds the same line. Change both together.
- The browser never hydrates, `main.ts` uses `createApp`, so it replaces the filled HTML with
  the same text rendered from the meta tag. The fallback line shows only where neither the
  tokens nor the tag exist, such as the Vite dev server.
- Required: `OPERATOR_NAME`, `_STREET`, `_POSTAL_CODE`, `_CITY` and `_EMAIL`. Optional: `_COUNTRY`,
  `_PHONE`, `_REPRESENTATIVE`, `_REGISTER`, `_VAT_ID`, `_CONTENT_RESPONSIBLE` and
  `_DATA_PROTECTION`. An empty optional value leaves its line out.
- The server refuses to start without a required value or with a placeholder such as `TODO`. The
  error names the variable and the rule, never the value. A local run needs them too, see
  `.env.example`.
- The chart `operator` block has the same names. The `ostendorf-govue` library fails the
  render without one of the five, through `operatorPages`. Every test suite sets them, and
  `task lint:helm` and `task validate:kubeconform` pass `OPERATOR_SET`.
- `OPERATOR_PHONE` is in international form, because the `wa.me` link is built from its digits.
  Without it the page has no phone and WhatsApp row and the VCF has no TEL line.
- The `simon@ostendorf.tech` row, the dev email `simon@ostendorf.dev` and the VCF website
  `https://ostendorf.dev` are the brand's, not operator facts. The dev email row and the VCF
  email stay fixed with and without an operator. The operator email is for the legal pages only.

## The theme is generated

`web/src/theme/link.css` comes from the two seeds in `web/src/theme/seeds.json`. Never edit the
CSS by hand. govue's consumer package does not ship the generator, so run it from the module
cache of the pinned govue version, with Node from `mise`:

```sh
node "$(go list -m -f '{{.Dir}}' github.com/ostendorf-cloud/govue)/web/scripts/generate-theme.ts" \
  --config web/src/theme/seeds.json --out web/src/theme/link.css
```

The seeds are set, a violet accent on a blue grey neutral. The favicon artwork is still a
placeholder until the owner decides. `themeColorLight` and `themeColorDark` in
`cmd/website/site.go` equal the `--color-bg` pair in `link.css`, and a test pins that. They are
the site pair for any page without an entry, such as the 404 page.

The profile and legal pages carry the bar colours of their own ground through govue's
`Config.ThemeColorRoutes`, built by `themeColorRoutes()` in `site.go`, one entry per language.
The pairs are `--vt-bg` in `vtech.css`, `--dv-bg` in `dev.css` and `--lg-bg` in `legal.css`.
`TestThemeColorRoutesMatchTheBars` pins them, so change a background and its pair together.
govue writes the tags into the served document, so a client side navigation keeps the tags of
the page that was loaded.

## The profiles

- Routes are `/de/vtech`, `/en/vtech`, `/de/dev` and `/en/dev`. `/de` and `/en` redirect to the
  vtech page through govue's `Config.Redirects` in `site.go`. `/` goes to the language first.
- `VtechPage.vue` lists the `event` group, `DevPage.vue` the `dev` group. Both keep the VCF
  download. They pass `profile` to `AppLayout`, which shows the profile switch in the header.
- The `event` group is the phone number and WhatsApp, both only while the operator has a phone,
  then Instagram, `ostendorf.tech`, `simon@ostendorf.tech` and Facebook as the last row. The
  `dev` group is the website, the brand's email `simon@ostendorf.dev`, LinkedIn and GitHub,
  without Facebook and
  `ostendorf.tech`. `links.test.ts` pins both lists, with and without a phone.
- The profile switch is `ProfileSwitch.vue`, a slider of two real links in the govue header
  nav slot, styled in `web/src/styles/profile-switch.css`. The click slides the thumb for 180 ms,
  then follows the link, at once under `prefers-reduced-motion`.
- Both pages share one skeleton, `ProfileLayout.vue`: the title block (mark, title, subtitle),
  the links as rows (icon tile, label and handle, trailing detail) and the VCF download. The
  pages only fill its slots. No link carries a counter or a number. Size, spacing and structure
  live in `web/src/styles/profile.css`, which has no colour of its own and reads the `--pf-*`
  roles that each profile sets on its root. `ProfileLayout.test.ts` and `profiles.test.ts`
  pin the skeleton and the absence of a counter.
- The details stay per page. Vtech has the equalizer logo, the stage beams and a level meter in
  the trailing slot of every row. Dev has the shell prompt with a blinking cursor, mono text and
  an arrow in the trailing slot.
- govue holds one theme per site and one light and dark switch. So the profiles do not have
  themes of their own. `web/src/styles/vtech.css` and `dev.css` hold the palette and the
  details, as `light-dark()` custom properties on `:root:has(.vt-root)` and
  `:root:has(.dv-root)`.
- The header and the footer are govue's and are never copied. Each profile file remaps the
  shared role tokens in `:root[data-theme]:has(.vt-root)` and `:root[data-theme]:has(.dv-root)`,
  so the bars take the page background and text, and a border separates them. The accent roles
  never map to the violet or danger colours of `link.css`. `web/src/styles/bars.test.ts` checks
  that, the 4.5:1 contrast in four combinations, and that every role a bar uses is mapped.
  `web/src/styles/legal.css` does the same for the legal pages.
- The legal pages are neutral, in the family of the dev page. `legal.css` maps the background,
  surface, border, text and accent roles to greys as `light-dark()` pairs, so no violet or pink
  shows, not even the body below the footer. The legal text links are underlined instead of
  violet. The `.lg-root` wrapper sits between `#app` and `main`, so govue's `#app > main` grow
  rule does not match. `.lg-root` grows itself, which keeps the footer at the bottom of a short
  page. `web/src/styles/legal.test.ts` pins the greys, the contrast and that layout.
- Every animation stops in the `prefers-reduced-motion` block of its file, in `profile.css`,
  `vtech.css` and `dev.css`. A test checks that.

## The legal texts follow the site

The imprint and privacy texts in `web/src/legal` follow the ostendorf.tech texts in structure and
wording, and differ where this site does something else. Read the source in ostendorf.tech
(`web/src/views/ImprintView.vue` and `PrivacyView.vue`) before a change, and keep its sections
and phrases wherever the site behaves the same.

- Dropped, because the site has none: the contact form, the Instagram feed, the WhatsApp
  Business account, the terms and the dispute resolution section.
- Rewritten: the cookie section. The language switch sets `govue-language`, so the sentence "no
  cookies" of ostendorf.tech is false here. The rate limiting and log sections name the VCF
  download and no form.
- The retention periods (30 days, 14 months, 15 days in backups), the own hardware in Germany
  and the legal basis equal ostendorf.tech. The code and the chart set none of them. They are
  the owner's promise about the cluster and the Umami instance.

Change the texts in the same pull request as any feature that changes what is collected, and
check each statement against the code, not against the source text. `legalTexts.test.ts` pins
the sections, the dropped ones and the retention figures. The owner reviews every text. They are
not legal advice. There is no terms page, so `/terms` and `/agb` answer 404, and
`task prerender` ends with `govue-check-legal`.

## govue's two halves move together

`go.mod` and `web/package.json` must name the same govue tag. `renovate.json` groups both as
`govue`, with a regex manager for the `&path:/web` specifier that Renovate's npm manager skips.
The group's `constraints.pnpm` equals the pin in `mise.toml`: move both together.

## The chart builds on two library charts

- `ostendorf-govue` provides the names and labels, the container ports, both Services, the
  probes, the shared env (`ADDR`, `METRICS_ADDR`, `LOG_LEVEL`, `TRUSTED_PROXIES`, `OPERATOR_*`) and
  the security contexts. It reads top level values, so `service`, `probes`, `logLevel`,
  `trustedProxies`, `operator`, `operatorPages`, `podSecurityContext` and `securityContext` are
  copied from the library's value blocks. Move them with a library bump. The chart appends
  `SITE_URL` and `UMAMI_*` to the env list.
- `operatorPages` stays `true` and the schema pins it. The library then fails the render without
  the five required operator values. The app ignores `OPERATOR_PAGES`.
- `trustedProxies` lists the controller or Gateway pods, not the whole pod range. The guard in
  `templates/deployment.yaml` fails the render while `ingress.enabled` or `httpRoute.enabled` is
  true and the value is empty.
- `values.schema.json` refuses a prefix length 0. `tests/trusted_proxies_test.yaml` pins both.
- A test or a `task lint:helm` case that turns a route on sets `trustedProxies`.
- `ostendorf-netpol` builds the NetworkPolicy. The http port is admitted only from
  `networkPolicy.ingressController`, which needs its namespace selector while the policy is on.
  The library always adds the DNS egress from `networkPolicy.dns.to`, and the chart adds Umami
  egress only while `config.umami.url` is set. Everything else is denied.
- There is no admin port. The metrics port, default 9090, is on the container port `metrics` and
  on its own ClusterIP Service `<fullname>-metrics`, which the main Service never carries. It is
  admitted from `networkPolicy.scraper.from` through the `ostendorf-netpol` library chart's
  `scraperRule`. The rule is always on while the policy is on, an empty list fails the render, and
  the default peer is the namespace `monitoring`. `metrics.serviceMonitor.enabled` renders an
  optional ServiceMonitor that selects the metrics Service and scrapes the port `metrics`.

## Verify before committing

```sh
task check
```

`task --list` shows the individual targets, including the small ones `task check` aggregates.

## Deviations

- `LICENSE` is proprietary, all rights reserved, not the baseline's Apache-2.0. This is one
  person's own site, like the sibling sites. `NOTICE` records what `LICENSE` does not cover.
  The owner still confirms this, see the open questions in the concept doc.
- `helm-unittest` is pinned in `mise.toml` through mise's generic `github:` backend, because it
  is not in the mise registry, and a `postinstall` hook copies it. `task test:helm` builds its
  own plugin directory, because the hook runs only on a fresh install.
- No `internal/depsync` check of the govue version and no pnpm drift tests, unlike the sibling
  sites. Renovate's group keeps the two halves together.
