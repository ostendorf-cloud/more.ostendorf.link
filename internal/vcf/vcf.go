// Package vcf writes a vCard 3.0 file (RFC 2426) for one contact. It knows no HTTP
// and holds no contact data: the caller passes both.
package vcf

import (
	"errors"
	"fmt"
	"strings"
	"unicode"
	"unicode/utf8"
)

// MaxLineOctets is the longest physical line RFC 2426 allows, the line break not
// counted. A longer content line is folded.
const MaxLineOctets = 75

const crlf = "\r\n"

// ErrInvalid is wrapped by every error Encode returns for a bad contact.
var ErrInvalid = errors.New("invalid contact")

// Contact is what the file carries: a name, an optional phone number, one email address
// and one website. Nothing else goes into the file.
type Contact struct {
	// Given is optional: a name that is not a person's, such as a company, goes into
	// Family alone.
	Given  string
	Family string
	// Phone is optional. An empty one leaves the TEL line out of the file.
	Phone string
	Email string
	// URL is an absolute http or https address. RFC 2426 types it as a URI, so it is
	// written as given and never escaped.
	URL string
}

// Encode returns the vCard text of c: CRLF line ends, values escaped, content lines
// folded at MaxLineOctets octets.
func Encode(c Contact) ([]byte, error) {
	if err := c.validate(); err != nil {
		return nil, err
	}
	lines := []string{
		"BEGIN:VCARD",
		"VERSION:3.0",
		"N:" + escapeText(c.Family) + ";" + escapeText(c.Given) + ";;;",
		"FN:" + escapeText(strings.TrimSpace(c.Given+" "+c.Family)),
	}
	if strings.TrimSpace(c.Phone) != "" {
		lines = append(lines, "TEL:"+escapeText(c.Phone))
	}
	lines = append(lines,
		"EMAIL;TYPE=INTERNET:"+escapeText(c.Email),
		"URL:"+c.URL,
		"END:VCARD",
	)
	var b strings.Builder
	for _, line := range lines {
		b.WriteString(fold(line))
		b.WriteString(crlf)
	}
	return []byte(b.String()), nil
}

func (c Contact) validate() error {
	var problems []error
	require := func(name, value string) {
		if strings.TrimSpace(value) == "" {
			problems = append(problems, fmt.Errorf("%w: %s is empty", ErrInvalid, name))
		}
		if !utf8.ValidString(value) {
			problems = append(problems, fmt.Errorf("%w: %s is not valid UTF-8", ErrInvalid, name))
		}
	}
	optional := func(name, value string) {
		if !utf8.ValidString(value) {
			problems = append(problems, fmt.Errorf("%w: %s is not valid UTF-8", ErrInvalid, name))
		}
	}
	require("family name", c.Family)
	optional("given name", c.Given)
	optional("phone", c.Phone)
	require("email", c.Email)
	require("url", c.URL)
	if strings.ContainsFunc(c.URL, func(r rune) bool { return unicode.IsSpace(r) || unicode.IsControl(r) }) {
		problems = append(problems, fmt.Errorf("%w: url holds white space or a control character", ErrInvalid))
	}
	if c.URL != "" && !strings.HasPrefix(c.URL, "https://") && !strings.HasPrefix(c.URL, "http://") {
		problems = append(problems, fmt.Errorf("%w: url is not an http or https address", ErrInvalid))
	}
	return errors.Join(problems...)
}

// escapeText escapes a TEXT value as RFC 2426 section 4 asks: backslash, semicolon
// and comma get a backslash, a line break becomes the two characters \n.
func escapeText(s string) string {
	s = strings.ReplaceAll(s, "\r\n", "\n")
	s = strings.ReplaceAll(s, "\r", "\n")
	var b strings.Builder
	for _, r := range s {
		switch r {
		case '\\', ';', ',':
			b.WriteByte('\\')
			b.WriteRune(r)
		case '\n':
			b.WriteString(`\n`)
		default:
			b.WriteRune(r)
		}
	}
	return b.String()
}

// fold splits a content line into physical lines of at most MaxLineOctets octets.
// A continuation line starts with one space, which counts toward its length. A
// UTF-8 sequence is never cut.
func fold(line string) string {
	if len(line) <= MaxLineOctets {
		return line
	}
	var b strings.Builder
	limit := MaxLineOctets
	size := 0
	for _, r := range line {
		n := utf8.RuneLen(r)
		if size+n > limit {
			b.WriteString(crlf)
			b.WriteByte(' ')
			size = 1
			limit = MaxLineOctets
		}
		b.WriteRune(r)
		size += n
	}
	return b.String()
}
