package vcf_test

import (
	"errors"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/vcf"
)

func contact() vcf.Contact {
	return vcf.Contact{
		Given:  "Erika",
		Family: "Example",
		Phone:  "+00 000 0000000",
		Email:  "contact@example.org",
		URL:    "https://example.org",
	}
}

func encode(t *testing.T, c vcf.Contact) string {
	t.Helper()
	out, err := vcf.Encode(c)
	if err != nil {
		t.Fatalf("Encode() error = %v", err)
	}
	return string(out)
}

func TestEncode_Card(t *testing.T) {
	t.Parallel()

	want := "BEGIN:VCARD\r\n" +
		"VERSION:3.0\r\n" +
		"N:Example;Erika;;;\r\n" +
		"FN:Erika Example\r\n" +
		"TEL:+00 000 0000000\r\n" +
		"EMAIL;TYPE=INTERNET:contact@example.org\r\n" +
		"URL:https://example.org\r\n" +
		"END:VCARD\r\n"
	if got := encode(t, contact()); got != want {
		t.Errorf("Encode() = %q, want %q", got, want)
	}
}

func TestEncode_WithoutPhone(t *testing.T) {
	t.Parallel()

	c := contact()
	c.Phone = ""
	got := encode(t, c)
	if strings.Contains(got, "TEL") {
		t.Errorf("Encode() = %q, want no TEL line without a phone", got)
	}
	if !strings.Contains(got, "EMAIL;TYPE=INTERNET:contact@example.org\r\n") {
		t.Errorf("Encode() = %q, want the email line", got)
	}
}

func TestEncode_FamilyNameOnly(t *testing.T) {
	t.Parallel()

	c := contact()
	c.Given = ""
	c.Family = "Example Company"
	got := encode(t, c)
	for _, want := range []string{"N:Example Company;;;;\r\n", "FN:Example Company\r\n"} {
		if !strings.Contains(got, want) {
			t.Errorf("Encode() = %q, want it to contain %q", got, want)
		}
	}
}

func TestEncode_LineEnds(t *testing.T) {
	t.Parallel()

	got := encode(t, contact())
	if strings.Count(got, "\n") != strings.Count(got, "\r\n") {
		t.Errorf("a bare line feed is in the output: %q", got)
	}
	if strings.Contains(strings.ReplaceAll(got, "\r\n", ""), "\r") {
		t.Errorf("a bare carriage return is in the output: %q", got)
	}
	if !strings.HasSuffix(got, "END:VCARD\r\n") {
		t.Errorf("the output does not end with a CRLF terminated END line: %q", got)
	}
}

func TestEncode_Escaping(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name   string
		mutate func(*vcf.Contact)
		want   string
	}{
		{"comma in the given name", func(c *vcf.Contact) { c.Given = "Erika, Dr." }, "FN:Erika\\, Dr. Example\r\n"},
		{"semicolon in the family name", func(c *vcf.Contact) { c.Family = "Exa;mple" }, "N:Exa\\;mple;Erika;;;\r\n"},
		{"backslash in the phone", func(c *vcf.Contact) { c.Phone = `+00\1` }, "TEL:+00\\\\1\r\n"},
		{"line feed in the email", func(c *vcf.Contact) { c.Email = "a\nb@example.org" }, "EMAIL;TYPE=INTERNET:a\\nb@example.org\r\n"},
		{"CRLF in the email", func(c *vcf.Contact) { c.Email = "a\r\nb@example.org" }, "EMAIL;TYPE=INTERNET:a\\nb@example.org\r\n"},
		{"carriage return in the email", func(c *vcf.Contact) { c.Email = "a\rb@example.org" }, "EMAIL;TYPE=INTERNET:a\\nb@example.org\r\n"},
		{"comma in the url stays as written", func(c *vcf.Contact) { c.URL = "https://example.org/a,b;c" }, "URL:https://example.org/a,b;c\r\n"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			c := contact()
			tt.mutate(&c)
			if got := encode(t, c); !strings.Contains(got, tt.want) {
				t.Errorf("Encode() = %q, want it to contain %q", got, tt.want)
			}
		})
	}
}

func TestEncode_Folding(t *testing.T) {
	t.Parallel()

	long := strings.Repeat("a", 200)
	tests := []struct {
		name   string
		mutate func(*vcf.Contact)
	}{
		{"long ascii url", func(c *vcf.Contact) { c.URL = "https://example.org/" + long }},
		{"long ascii email", func(c *vcf.Contact) { c.Email = long + "@example.org" }},
		{"long two octet names", func(c *vcf.Contact) { c.Family = strings.Repeat("ü", 120) }},
		{"long three octet names", func(c *vcf.Contact) { c.Given = strings.Repeat("€", 90) }},
		{"long four octet names", func(c *vcf.Contact) { c.Given = strings.Repeat("😀", 70) }},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			c := contact()
			tt.mutate(&c)
			got := encode(t, c)

			lines := strings.Split(strings.TrimSuffix(got, "\r\n"), "\r\n")
			folded := false
			for _, line := range lines {
				if len(line) > vcf.MaxLineOctets {
					t.Errorf("line of %d octets is longer than %d: %q", len(line), vcf.MaxLineOctets, line)
				}
				if !utf8.ValidString(line) {
					t.Errorf("line is cut inside a UTF-8 sequence: %q", line)
				}
				if strings.HasPrefix(line, " ") {
					folded = true
				}
			}
			if !folded {
				t.Error("no continuation line in the output")
			}

			// Unfolding gives back the unfolded content: remove CRLF plus one space.
			unfolded := strings.ReplaceAll(got, "\r\n ", "")
			if strings.Contains(unfolded, "\r\n ") {
				t.Errorf("a continuation line is left after unfolding: %q", unfolded)
			}
			want := c.URL
			if !strings.Contains(unfolded, "URL:"+want+"\r\n") {
				t.Errorf("unfolded output lacks the url %q", want)
			}
		})
	}
}

func TestEncode_FoldsAtTheLimit(t *testing.T) {
	t.Parallel()

	// "URL:" is 4 octets, so a 71 octet url makes a line of exactly 75 octets.
	c := contact()
	c.URL = "https://" + strings.Repeat("a", 71-len("https://"))
	if got := encode(t, c); strings.Contains(got, "\r\n ") {
		t.Errorf("a line of exactly %d octets is folded: %q", vcf.MaxLineOctets, got)
	}

	c.URL += "a"
	got := encode(t, c)
	if !strings.Contains(got, "\r\n a\r\n") {
		t.Errorf("a line of %d octets is not folded: %q", vcf.MaxLineOctets+1, got)
	}
}

func TestEncode_Invalid(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name   string
		mutate func(*vcf.Contact)
	}{
		{"empty family name", func(c *vcf.Contact) { c.Family = "" }},
		{"blank family name", func(c *vcf.Contact) { c.Family = "  " }},
		{"empty email", func(c *vcf.Contact) { c.Email = "" }},
		{"empty url", func(c *vcf.Contact) { c.URL = "" }},
		{"url without a scheme", func(c *vcf.Contact) { c.URL = "example.org" }},
		{"url with a line feed", func(c *vcf.Contact) { c.URL = "https://example.org/\nEND:VCARD" }},
		{"url with a space", func(c *vcf.Contact) { c.URL = "https://example.org/a b" }},
		{"name that is not UTF-8", func(c *vcf.Contact) { c.Given = "Er\xffika" }},
		{"phone that is not UTF-8", func(c *vcf.Contact) { c.Phone = "+00\xff" }},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			c := contact()
			tt.mutate(&c)
			if _, err := vcf.Encode(c); !errors.Is(err, vcf.ErrInvalid) {
				t.Errorf("Encode() error = %v, want ErrInvalid", err)
			}
		})
	}
}
