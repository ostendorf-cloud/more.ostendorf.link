package main

import (
	"os"
	"regexp"
	"strings"
	"testing"

	"github.com/ostendorf-cloud/govue/favicon"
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

func TestContactPhoneMatchesThePage(t *testing.T) {
	links := readWeb(t, "src/data/links.ts")
	if !strings.Contains(links, "'"+contact.Phone+"'") {
		t.Errorf("web/src/data/links.ts does not list the VCF phone number %q", contact.Phone)
	}
}

func TestContactDefaultsAreListedOnThePage(t *testing.T) {
	links := readWeb(t, "src/data/links.ts")
	for _, want := range []string{contact.Email, contact.URL} {
		if !strings.Contains(links, want) && !strings.Contains(links, strings.TrimPrefix(want, "https://")) {
			t.Errorf("web/src/data/links.ts does not list %q", want)
		}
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
