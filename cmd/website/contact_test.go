package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"strings"
	"testing"

	"github.com/ostendorf-cloud/govue/favicon"
	"github.com/ostendorf-cloud/govue/operator"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/vcf"
)

// readWeb reads a file of the web package, relative to the repository root.
func readWeb(t *testing.T, path string) string {
	t.Helper()
	b, err := os.ReadFile("../../web/" + path)
	if err != nil {
		t.Fatalf("read %s: %v", path, err)
	}
	return string(b)
}

func TestContactOf(t *testing.T) {
	tests := []struct {
		name string
		op   operator.Operator
		want vcf.Contact
	}{
		{
			name: "all fields",
			op:   operator.Operator{Name: "Erika Example", Phone: "+00 000 0000000", Email: "contact@example.org"},
			want: vcf.Contact{Given: "Erika", Family: "Example", Phone: "+00 000 0000000", Email: "simon@ostendorf.dev", URL: contactURL},
		},
		{
			name: "no phone",
			op:   operator.Operator{Name: "Erika Example", Email: "contact@example.org"},
			want: vcf.Contact{Given: "Erika", Family: "Example", Email: "simon@ostendorf.dev", URL: contactURL},
		},
		{
			name: "one word name",
			op:   operator.Operator{Name: "Example", Email: "contact@example.org"},
			want: vcf.Contact{Family: "Example", Email: "simon@ostendorf.dev", URL: contactURL},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := contactOf(tt.op); got != tt.want {
				t.Errorf("contactOf() = %+v, want %+v", got, tt.want)
			}
		})
	}
}

func TestSplitName(t *testing.T) {
	tests := []struct {
		name, in, wantGiven, wantFamily string
	}{
		{"two words", "Erika Example", "Erika", "Example"},
		{"three words", "Erika Maria Example", "Erika Maria", "Example"},
		{"one word", "Example", "", "Example"},
		{"surrounding space", "  Erika Example ", "Erika", "Example"},
		{"empty", "", "", ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			given, family := splitName(tt.in)
			if given != tt.wantGiven || family != tt.wantFamily {
				t.Errorf("splitName(%q) = %q, %q, want %q, %q", tt.in, given, family, tt.wantGiven, tt.wantFamily)
			}
		})
	}
}

func TestVCFHandlerCarriesTheOperator(t *testing.T) {
	op := operator.Operator{Name: "Erika Example", Phone: "+00 000 0000000", Email: "contact@example.org"}
	h, err := vcfHandler(op)
	if err != nil {
		t.Fatalf("vcfHandler: %v", err)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/contact.vcf", nil))
	body := rec.Body.String()
	for _, want := range []string{"FN:Erika Example", "TEL", "+00 000 0000000", "simon@ostendorf.dev"} {
		if !strings.Contains(body, want) {
			t.Errorf("card lacks %q: %q", want, body)
		}
	}
	if strings.Contains(body, op.Email) {
		t.Errorf("card carries the operator email: %q", body)
	}
}

func TestVCFHandlerWithoutAPhone(t *testing.T) {
	h, err := vcfHandler(operator.Operator{Name: "Erika Example", Email: "contact@example.org"})
	if err != nil {
		t.Fatalf("vcfHandler: %v", err)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/contact.vcf", nil))
	if body := rec.Body.String(); strings.Contains(body, "TEL") {
		t.Errorf("card has a TEL line without a phone number: %q", body)
	}
}

func TestVCFHandlerRefusesAnOperatorWithoutAName(t *testing.T) {
	if _, err := vcfHandler(operator.Operator{Email: "contact@example.org"}); err == nil {
		t.Error("vcfHandler accepted an operator without a name")
	}
}

// lightDarkPair reads the light-dark() pair of a custom property from a stylesheet of the web
// package, both halves as hex colours.
func lightDarkPair(t *testing.T, path, property string) favicon.ThemeColors {
	t.Helper()
	css := readWeb(t, path)
	re := regexp.MustCompile(regexp.QuoteMeta(property) + `:\s*light-dark\((#[0-9a-fA-F]{6}),\s*(#[0-9a-fA-F]{6})\)`)
	m := re.FindStringSubmatch(css)
	if m == nil {
		t.Fatalf("web/%s has no %s light-dark pair of hex colours", path, property)
	}
	return favicon.ThemeColors{Light: m[1], Dark: m[2]}
}

func TestThemeColorsMatchTheTheme(t *testing.T) {
	want := lightDarkPair(t, "src/theme/link.css", "--color-bg")
	if !strings.EqualFold(want.Light, themeColorLight) {
		t.Errorf("themeColorLight = %s, theme says %s", themeColorLight, want.Light)
	}
	if !strings.EqualFold(want.Dark, themeColorDark) {
		t.Errorf("themeColorDark = %s, theme says %s", themeColorDark, want.Dark)
	}
}

// TestThemeColorRoutesMatchTheBars pins the pair of every profile and legal route to the page
// background its bars take, so a changed bar colour fails here until the pair follows.
func TestThemeColorRoutesMatchTheBars(t *testing.T) {
	routes := themeColorRoutes()
	for _, tt := range []struct {
		name     string
		css      string
		property string
		pages    []string
	}{
		{"vtech", "src/styles/vtech.css", "--vt-bg", []string{"vtech"}},
		{"dev", "src/styles/dev.css", "--dv-bg", []string{"dev"}},
		{"legal", "src/styles/legal.css", "--lg-bg", []string{"imprint", "privacy"}},
	} {
		t.Run(tt.name, func(t *testing.T) {
			want := lightDarkPair(t, tt.css, tt.property)
			for _, lang := range languages {
				for _, page := range tt.pages {
					route := "/" + lang + "/" + page
					got, ok := routes[route]
					if !ok {
						t.Errorf("%s has no theme colour pair", route)
						continue
					}
					if !strings.EqualFold(got.Light, want.Light) {
						t.Errorf("%s light = %s, %s in %s says %s", route, got.Light, tt.property, tt.css, want.Light)
					}
					if !strings.EqualFold(got.Dark, want.Dark) {
						t.Errorf("%s dark = %s, %s in %s says %s", route, got.Dark, tt.property, tt.css, want.Dark)
					}
				}
			}
		})
	}
}

// TestThemeColorRoutesHoldNoOtherPage keeps a route out of the table unless a test above
// covers its colour.
func TestThemeColorRoutesHoldNoOtherPage(t *testing.T) {
	if got, want := len(themeColorRoutes()), 4*len(languages); got != want {
		t.Errorf("themeColorRoutes has %d entries, want %d", got, want)
	}
}
