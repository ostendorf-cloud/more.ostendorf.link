# Link page

## Problem

- Simon Ostendorf has two professional profiles: event technology and development.
- Each profile has its own links, its own email addresses and its own website.
- A visitor who scans a QR code or follows a short link needs one page with all of them.
- Today the page is a static HTML file in `old_images`. It has no legal pages and no light mode.
- Saving the contact in a phone needs typing. Nothing offers the data as a contact file.

## Goals

- One page lists two groups, event technology and development, in a neutral design.
- Each link shows an icon, a name and a handle line, and works on a phone width.
- Light and dark mode follow the shared theme and its switch.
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
- The site writes only the link list, the theme seeds, the VCF button and the legal texts.
- Public pages live under `/de/` and `/en/`. The root and the legal aliases redirect server side.
- The page counts views with the shared Umami integration. The chart copies the siblings.
- The chart carries a default deny NetworkPolicy and runs as user 65532.

## Alternatives

- Static files behind nginx. It cannot set the VCF headers per route without extra config.
- Generating the VCF at build time. It would still need a server rule for the headers.
- A second API image like ostendorf.tech. It doubles image, chart and CI for one route.
- The hand written webapp of the older sibling sites. govue now ships it.

## Open questions

- Which email and website does the VCF carry?
  Proposal: `simon@ostendorf.dev` and `https://ostendorf.dev`. Owner decides.
- Is the page bilingual, or English only like ostendorf.dev? The build assumes German and English.
- Which license applies? The siblings are proprietary. The baseline default is Apache-2.0. Owner decides.
- Which email do the legal pages name as the contact? The build assumes `simon@ostendorf.dev`.
- The owner reviews the legal texts. They are not legal advice.
- Which theme seeds and favicon artwork does the page use? A neutral placeholder ships first.
- Which file name does the download use? Proposal: `simon-ostendorf.vcf` at `/contact.vcf`.
- Which phone type does the VCF carry? The build writes none.
- Which govue version applies? The build uses v0.12.0, the siblings use older ones.

## Related

- [ADR 0001](../adr/0001-serve-the-link-page-and-vcf-from-one-go-binary.md)
