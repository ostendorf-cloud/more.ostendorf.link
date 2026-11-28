package main

import (
	"fmt"
	"net/http"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/server"
	"github.com/ostendorf-cloud/more.ostendorf.link/internal/vcf"
)

// vcfFilename is the name the browser offers for the download.
const vcfFilename = "simon-ostendorf.vcf"

// contact is what the VCF file carries. The email address and the website are the
// development ones, the default of the open question in docs/concepts/link-page.md.
// web/src/data/links.ts lists the same phone number, and contact_test.go compares them.
var contact = vcf.Contact{
	Given:  "Simon",
	Family: "Ostendorf",
	Phone:  "+49 1573 0971784",
	Email:  "simon@ostendorf.dev",
	URL:    "https://ostendorf.dev",
}

// vcfHandler encodes contact once and serves the result.
func vcfHandler() (http.Handler, error) {
	body, err := vcf.Encode(contact)
	if err != nil {
		return nil, fmt.Errorf("encode contact: %w", err)
	}
	return server.VCFHandler(body, vcfFilename)
}
