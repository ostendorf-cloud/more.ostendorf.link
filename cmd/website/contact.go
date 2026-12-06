package main

import (
	"fmt"
	"net/http"
	"strings"

	"github.com/ostendorf-cloud/govue/operator"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/server"
	"github.com/ostendorf-cloud/more.ostendorf.link/internal/vcf"
)

// vcfFilename is the name the browser offers for the download. It carries the brand name of the
// site, not an operator fact, and the file name stays an open question in the concept doc.
const vcfFilename = "simon-ostendorf.vcf"

// contactURL is the website the VCF carries, the development one, the default of the open
// question in docs/concepts/link-page.md. It is the site's own link, no operator fact.
const contactURL = "https://ostendorf.dev"

// contactEmail is the development email address the VCF carries. Like contactURL and
// simon@ostendorf.tech it is a brand fact, not an operator fact. The operator email stays in
// the legal pages. web/src/data/links.ts holds the same address.
const contactEmail = "simon@ostendorf.dev"

// contactOf is what the VCF file carries: the name and the phone number of the operator, read
// from the deployment, and the fixed email address and website of the brand. An operator
// without a phone number gets a card without a TEL line.
func contactOf(op operator.Operator) vcf.Contact {
	given, family := splitName(op.Name)
	return vcf.Contact{
		Given:  given,
		Family: family,
		Phone:  op.Phone,
		Email:  contactEmail,
		URL:    contactURL,
	}
}

// splitName splits a name at its last space into the given and the family name. A name
// without a space, such as a company, is a family name alone.
func splitName(name string) (given, family string) {
	name = strings.TrimSpace(name)
	i := strings.LastIndex(name, " ")
	if i < 0 {
		return "", name
	}
	return strings.TrimSpace(name[:i]), strings.TrimSpace(name[i+1:])
}

// vcfHandler encodes the contact of op once and serves the result.
func vcfHandler(op operator.Operator) (http.Handler, error) {
	body, err := vcf.Encode(contactOf(op))
	if err != nil {
		return nil, fmt.Errorf("encode contact: %w", err)
	}
	return server.VCFHandler(body, vcfFilename)
}
