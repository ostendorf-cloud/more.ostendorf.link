package main

import (
	"os"
	"regexp"
	"strings"
	"testing"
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

func TestThemeColorsMatchTheTheme(t *testing.T) {
	css := readWeb(t, "src/theme/link.css")
	m := regexp.MustCompile(`--color-bg:\s*light-dark\((#[0-9a-fA-F]{6}),\s*(#[0-9a-fA-F]{6})\)`).FindStringSubmatch(css)
	if m == nil {
		t.Fatal("web/src/theme/link.css has no --color-bg light-dark pair")
	}
	if !strings.EqualFold(m[1], themeColorLight) {
		t.Errorf("themeColorLight = %s, theme says %s", themeColorLight, m[1])
	}
	if !strings.EqualFold(m[2], themeColorDark) {
		t.Errorf("themeColorDark = %s, theme says %s", themeColorDark, m[2])
	}
}
