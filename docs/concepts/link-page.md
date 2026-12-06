# Link page

## Problem

- Simon Ostendorf has two professional profiles: event technology and development.
- Each profile has its own links, its own email addresses and its own website.
- A visitor who scans a QR code or follows a short link needs one page with all of them.
- Today the page is a static HTML file in `old_images`. It has no legal pages and no light mode.
- Saving the contact in a phone needs typing. Nothing offers the data as a contact file.

## Goals

- Two profile pages, event technology (`vtech`) and development (`dev`), that share one
  skeleton and keep their own details.
- Each profile page links to the other one in the same language.
- The vtech page lists the phone number, WhatsApp, Instagram, the website `ostendorf.tech`, the
  email `simon@ostendorf.tech` and Facebook, in that order. Facebook is the last row.
- The dev page lists the website, the email `simon@ostendorf.dev`, LinkedIn and GitHub, in that
  order. The email is the brand's, fixed, never the operator's.
- Each link shows an icon, a name and a handle line, and works on a phone width.
- Light and dark mode follow the shared theme and its switch, whichever profile is shown.
- Both looks keep their dark colours from the old pages and have a designed light variant.
- Every animation stops under `prefers-reduced-motion`, and the text meets WCAG AA.
- One button downloads a VCF 3.0 file with name, phone, email and website.
- The download answers `text/vcard` with `Content-Disposition: attachment` and a file name.
- Unit tests cover escaping, line folding at 75 octets and CRLF line ends.
- Own imprint and privacy pages in German and English with the fixed routes and redirects.
- A footer on every page links the imprint and the privacy page.
- One non root image, one Helm chart and CI like the sibling sites.

## Non goals

- Infrastructure for the host name `more.ostendorf.link`.
- A photo, an organisation, a title or a postal address in the VCF file.
- Terms. The site sells nothing, so `/terms` and `/agb` stay 404.
- A dispute resolution section in the imprint.
- A content management system. The links live in the source.
- The release.

## Approach

- One Go binary built on the govue `frontend` package serves the prerendered Vue pages.
- The binary adds `GET /contact.vcf` in front of the govue handler.
- The `internal/vcf` package writes the file. It has no HTTP code and no dependency.
- The page lists the links from one typed list in `web/src`. Icons are inline SVG.
- govue provides the layout, the theme, the language switch, the footer and the legal shell.
- The site writes only the link list, the theme seeds, the profile decoration, the VCF button
  and the legal texts.
- The imprint and privacy texts follow the ostendorf.tech texts in structure and wording. Each
  section stays only where this site does the same, and is rewritten where it differs:
  - Dropped: the contact form, the Instagram feed, the WhatsApp Business account, the terms and
    the dispute resolution section of the imprint. The site has none of them.
  - Rewritten: the cookie section, because the language switch sets one cookie,
    `govue-language`, where ostendorf.tech sets none. Also the rate limiting and log
    sections, which name the VCF download and no form.
  - Added: the download of the contact file, the links to LinkedIn, GitHub and the own websites,
    and the host name and website id that the Umami counting sends.
  - Kept as the owner's promise: the 30 days for both logs, the 14 months for Umami data, the 15
    days in backups, the hosting on own hardware in Germany and the legal basis Art. 6(1)(f)
    GDPR. The code and the chart set none of these. They hold only while the cluster and the
    Umami instance are run that way. The pull request of the texts lists every deviation.
- Public pages are `/de/vtech`, `/en/vtech`, `/de/dev` and `/en/dev`, plus the legal pages.
- The root, `/de`, `/en` and the legal aliases redirect server side. `/` goes to the language
  first, then the language root goes to the vtech page, so the root takes two hops.
- govue has one theme per site and one light and dark switch. The profiles share the `link`
  theme and add their own colours as `light-dark()` custom properties in site CSS. The
  decoration lives there: stage, beams, equalizer, prompt and cursor.
- Both profile pages are built on one skeleton, the `ProfileLayout` component and
  `web/src/styles/profile.css`. A title block with a mark, the title and a subtitle sits on top.
  The links follow as rows of equal size: an icon tile, the label with its handle, and a
  trailing detail. The VCF download is last. No row carries a number or a counter.
- Each page keeps its details in its slots and in its own stylesheet. The vtech page has the
  equalizer logo, the swaying light beams and a level meter as the trailing detail. The dev page
  has the shell prompt with a blinking cursor, mono text and an arrow as the trailing detail.
  The skeleton has no colour of its own. Each profile maps its palette to the `--pf-*` roles,
  so both pages keep 4.5:1 contrast in light and dark, and a test checks that.
- The profile switch is a two position slider in the govue header, next to the light and dark
  switch. It is a `nav` with one real link per profile, so it works without script and in a
  prerendered page. The current link carries `aria-current="page"`. A click slides the thumb
  for 180 ms and then follows the link. Under `prefers-reduced-motion` it follows at once.
  If the load never completes, the thumb returns after three seconds, on a return to the tab
  and on a restore from the back forward cache. The switch is at most 26rem wide. It shows
  the full names from 24rem of content width, the track minus its padding and border, and the
  short ones below that.
- The header and the footer are govue's and are not copied. The profile files remap the shared
  role tokens (surface, border, text and the accent roles) on the root, in
  `:root[data-theme]:has(.vt-root)` and `:root[data-theme]:has(.dv-root)`. So the bars carry
  the page background and text in light and dark and a border sets them apart. The accent
  roles map to cyan on the vtech page and to the text colour on the dev page, so no violet,
  pink or red of the shared theme reaches a bar. `web/src/styles/bars.test.ts` checks the
  colours, 4.5:1 contrast in all four combinations and that exclusion.
- The imprint and privacy pages are neutral, in the family of the dev page. `legal.css` maps
  the background, surface, border and text roles to greys in light and dark, and the accent
  roles to the text colour. So no violet or pink shows on the page, the bars or below the
  footer. Their text links are underlined, because the accent no longer sets them apart by
  colour.
- The footer sits at the bottom of a short legal page and below the text of a long one.
  govue's `#app` is a column of at least the window height, and only a direct child `main`
  grows. The legal wrapper hides `main`, so `.lg-root` grows in its place. `legal.test.ts`
  checks the greys, the 4.5:1 contrast and this layout.
- The shared accent is the violet of the vtech brand, and the theme's danger colours are pink.
  govue has no header text token and no footer tokens, so the roles are the only way in. A
  govue change would add `--color-header-text`, `--color-footer-bg`, `--color-footer-border`
  and a footer link token, and the remap could shrink to those.
- The browser bar follows the page. govue's `Config.ThemeColorRoutes` gives each profile page
  and each legal page, in both languages, a light and a dark `theme-color` equal to the page
  background its bars take: `--vt-bg`, `--dv-bg` and `--lg-bg`. A page without an entry, such
  as the 404 page, keeps the site pair, the `--color-bg` of the theme. `cmd/website` tests pin
  every pair to its stylesheet. The tags apply to a full page load, a client side navigation
  keeps the tags of the page that was loaded.
- The page counts views with the shared Umami integration. The chart copies the siblings.
- The operator facts are not in the repository. govue's `operator` package reads the
  `OPERATOR_*` variables, five required and seven optional, and the server refuses to start
  without the required ones. The deployment sets them through the chart's `operator` values.
  The imprint, the privacy page, the contact links and the VCF share that one operator.
- The imprint and the privacy page name the operator in the HTML. The prerender has no
  `document`, so it writes govue's operator tokens as text, and the server fills them at start
  from the same operator. A visitor without JavaScript reads the operator. The browser renders
  the same text from the meta tag. The email and the phone number are links only in the
  browser, because a token is text and a link is an attribute. The fallback line stays for a
  page that has neither the tokens nor the meta tag, such as the Vite dev server.
- The chart carries a default deny NetworkPolicy and runs as user 65532.

## Alternatives

- Static files behind nginx. It cannot set the VCF headers per route without extra config.
- Generating the VCF at build time. It would still need a server rule for the headers.
- A second API image like ostendorf.tech. It doubles image, chart and CI for one route.
- The hand written webapp of the older sibling sites. govue now ships it.

## Open questions

- Which website does the VCF carry? Proposal: `https://ostendorf.dev`. Owner decides. The email
  is the brand's `simon@ostendorf.dev`, fixed, the owner confirms it in review. The phone number
  is the operator's, from `OPERATOR_PHONE`.
- Is the page bilingual, or English only like ostendorf.dev? The build assumes German and English.
- Which license applies? The siblings are proprietary. The baseline default is Apache-2.0. Owner decides.
- Which email do the legal pages name as the contact? The deployment decides through
  `OPERATOR_EMAIL`, and `OPERATOR_DATA_PROTECTION` names a separate data protection contact.
- The owner reviews the legal texts. They are not legal advice.
- Does the cluster delete both logs after 30 days, and Umami data after 14 months with backups
  kept for 15 more days? The texts say so, nothing in this repository enforces it.
- Is Umami counting on in production? The chart default is off. The text describes it as on.
- Does the editorial responsibility line (Section 18(2) MStV) apply to a link page? It is kept
  as on ostendorf.tech.
- Is the language cookie free of consent as the text says? No lawyer has checked that for this
  site.
- Which favicon artwork does the page use? A neutral placeholder ships first. The theme seeds are set.
- The dev tagline is "DevOps & Cloud Engineer", taken from the old page without the employer.
- Which file name does the download use? Proposal: `simon-ostendorf.vcf` at `/contact.vcf`.
- Which phone type does the VCF carry? The build writes none.
- Which govue version applies? The build uses v0.16.0, the first with the `operator` package.

## Related

- [ADR 0001](../adr/0001-serve-the-link-page-and-vcf-from-one-go-binary.md)
