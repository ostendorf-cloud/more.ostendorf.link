package main

import (
	"fmt"
	"log/slog"
	"maps"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/config"
	"github.com/ostendorf-cloud/more.ostendorf.link/internal/embedfs"
)

// fixtureEnv is the environment of a test deployment: a made up operator on a reserved domain,
// every optional value set. No test names a real operator. A value of extra overrides it.
func fixtureEnv(extra map[string]string) func(string) string {
	values := map[string]string{
		"ALLOW_PLAIN_HTTP":             "true",
		"OPERATOR_NAME":                "Erika Example",
		"OPERATOR_STREET":              "Example Street 1",
		"OPERATOR_POSTAL_CODE":         "00000",
		"OPERATOR_CITY":                "Exampletown",
		"OPERATOR_EMAIL":               "contact@example.org",
		"OPERATOR_COUNTRY":             "Exampleland",
		"OPERATOR_PHONE":               "+00 000 0000000",
		"OPERATOR_REPRESENTATIVE":      "Max Example",
		"OPERATOR_REGISTER":            "Example register 000000",
		"OPERATOR_VAT_ID":              "XX000000000",
		"OPERATOR_CONTENT_RESPONSIBLE": "Erika Example, Example Street 1",
		"OPERATOR_DATA_PROTECTION":     "privacy@example.org",
	}
	maps.Copy(values, extra)
	return func(k string) string { return values[k] }
}

// newTestHandler builds the public handler on the real frontend build in dist. It needs
// "task web:build" and "task prerender" first, which "task test:go" declares.
func newTestHandler(t *testing.T) http.Handler {
	t.Helper()
	return newTestHandlerFor(t, fixtureEnv(nil))
}

// newTestHandlerFor is newTestHandler on the environment getenv.
func newTestHandlerFor(t *testing.T, getenv func(string) string) http.Handler {
	t.Helper()
	cfg, err := config.Load(getenv)
	if err != nil {
		t.Fatalf("config: %v", err)
	}
	build, err := embedfs.Subtree(distFS, "dist")
	if err != nil {
		t.Fatalf("subtree: %v", err)
	}
	s, handler, err := newServer(cfg, build, slog.New(slog.DiscardHandler), nil)
	if err != nil {
		t.Fatalf("newServer on the real build: %v", err)
	}
	t.Cleanup(func() { _ = s.Close(t.Context()) })
	return handler
}

func get(t *testing.T, h http.Handler, path, acceptLanguage string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequestWithContext(t.Context(), http.MethodGet, path, nil)
	if acceptLanguage != "" {
		req.Header.Set("Accept-Language", acceptLanguage)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestPagesOfTheRealBuild(t *testing.T) {
	h := newTestHandler(t)
	for _, tt := range []struct {
		path string
		want string
	}{
		{"/de/vtech", "Veranstaltungstechnik"},
		{"/en/vtech", "Event technology"},
		{"/de/dev", "DevOps"},
		{"/en/dev", "DevOps"},
		// The operator text of the legal pages is in TestLegalPagesNameTheOperatorWithoutJavaScript.
		{"/de/imprint", "Redaktionell verantwortlich"},
		{"/en/imprint", "Editorially responsible"},
		{"/de/privacy", "Hinweis zur verantwortlichen Stelle"},
		{"/en/privacy", "Information about the controller"},
	} {
		t.Run(tt.path, func(t *testing.T) {
			rec := get(t, h, tt.path, "")
			if rec.Code != http.StatusOK {
				t.Fatalf("status = %d, want 200", rec.Code)
			}
			if !strings.Contains(rec.Body.String(), tt.want) {
				t.Errorf("body lacks %q", tt.want)
			}
		})
	}
}

// TestProfileSwitchOfTheRealBuild checks that both profile pages carry the switch in the header
// in both languages, with the current profile announced and the other one linked.
func TestProfileSwitchOfTheRealBuild(t *testing.T) {
	h := newTestHandler(t)
	for _, tt := range []struct {
		lang, profile, other, label string
	}{
		{"de", "vtech", "dev", `aria-label="Profil"`},
		{"de", "dev", "vtech", `aria-label="Profil"`},
		{"en", "vtech", "dev", `aria-label="Profile"`},
		{"en", "dev", "vtech", `aria-label="Profile"`},
	} {
		path := "/" + tt.lang + "/" + tt.profile
		t.Run(path, func(t *testing.T) {
			body := get(t, h, path, "").Body.String()
			for _, want := range []string{
				tt.label,
				`data-position="` + tt.profile + `"`,
				`aria-current="page" data-profile="` + tt.profile + `" data-active="true"`,
				`href="/` + tt.lang + `/` + tt.other + `"`,
			} {
				if !strings.Contains(body, want) {
					t.Errorf("%s lacks %q", path, want)
				}
			}
		})
	}
}

// TestLinkListsOfTheRealBuild checks the links of both profile pages in both languages: the
// hrefs appear in the specified order, and the development page names neither Facebook nor
// the event technology site. The prerendered pages hold no operator, so the phone and the
// WhatsApp link are not among them. The bundle adds those rows in the browser, see
// web/src/data/links.test.ts. The development email address is the brand's, so the page
// carries it without an operator and never the operator email.
func TestLinkListsOfTheRealBuild(t *testing.T) {
	h := newTestHandler(t)
	lists := map[string]struct {
		hrefs  []string
		banned []string
	}{
		"vtech": {
			hrefs: []string{
				`href="https://instagram.com/simonostendorf.vtech"`,
				`href="https://ostendorf.tech"`,
				`href="mailto:simon@ostendorf.tech"`,
				`href="https://facebook.com/simonostendorf.vtech/"`,
			},
			banned: []string{"vt-channel", `href="tel:`, "wa.me"},
		},
		"dev": {
			hrefs: []string{
				`href="https://ostendorf.dev"`,
				`href="mailto:simon@ostendorf.dev"`,
				`href="https://linkedin.com/in/simonostendorf"`,
				`href="https://github.com/simonostendorf"`,
			},
			banned: []string{"facebook", "ostendorf.tech", "vt-channel", "mailto:contact@example.org"},
		},
	}
	for _, lang := range []string{"de", "en"} {
		for profile, list := range lists {
			hrefs := list.hrefs
			path := "/" + lang + "/" + profile
			t.Run(path, func(t *testing.T) {
				body := get(t, h, path, "").Body.String()
				at := 0
				for _, href := range hrefs {
					i := strings.Index(body[at:], href)
					if i < 0 {
						t.Fatalf("%s lacks %s after offset %d, in the order of the list", path, href, at)
					}
					at += i + len(href)
				}
				lower := strings.ToLower(body)
				for _, banned := range list.banned {
					if strings.Contains(lower, banned) {
						t.Errorf("%s mentions %q", path, banned)
					}
				}
				// Both pages are built on the shared skeleton, one row per link.
				for _, want := range []string{`class="pf-hero"`, `class="pf-links"`, `class="pf-save"`} {
					if !strings.Contains(body, want) {
						t.Errorf("%s lacks the shared skeleton part %s", path, want)
					}
				}
				if got := strings.Count(body, `class="pf-row"`); got != len(hrefs) {
					t.Errorf("%s has %d rows, want %d", path, got, len(hrefs))
				}
			})
		}
	}
}

// follow requests path and follows each redirect to the page it ends on. It returns the hops
// as "status path" lines, the last one being the answer.
func follow(t *testing.T, h http.Handler, path, acceptLanguage string) []string {
	t.Helper()
	var hops []string
	for range 5 {
		rec := get(t, h, path, acceptLanguage)
		hops = append(hops, fmt.Sprintf("%d %s", rec.Code, path))
		if rec.Code < 300 || rec.Code > 399 {
			return hops
		}
		path = rec.Header().Get("Location")
	}
	t.Fatalf("more than 5 hops: %v", hops)
	return nil
}

func TestRootRedirectsToTheVtechPage(t *testing.T) {
	h := newTestHandler(t)
	for _, tt := range []struct {
		path, acceptLanguage, wantFinal string
	}{
		{"/", "", "/de/vtech"},
		{"/", "de", "/de/vtech"},
		{"/", "en", "/en/vtech"},
		{"/de", "", "/de/vtech"},
		{"/de/", "", "/de/vtech"},
		{"/en", "", "/en/vtech"},
		{"/en/", "", "/en/vtech"},
	} {
		t.Run(tt.path+" "+tt.acceptLanguage, func(t *testing.T) {
			hops := follow(t, h, tt.path, tt.acceptLanguage)
			if want := "200 " + tt.wantFinal; hops[len(hops)-1] != want {
				t.Errorf("hops = %v, want the last to be %q", hops, want)
			}
			for _, hop := range hops[:len(hops)-1] {
				if !strings.HasPrefix(hop, "30") {
					t.Errorf("hop %q is not a redirect", hop)
				}
			}
		})
	}
}

func TestLegalRedirects(t *testing.T) {
	h := newTestHandler(t)
	for _, tt := range []struct {
		path, acceptLanguage, want string
	}{
		{"/imprint", "en", "/en/imprint"},
		{"/imprint", "de", "/de/imprint"},
		{"/privacy", "en", "/en/privacy"},
		{"/impressum", "en", "/de/imprint"},
		{"/datenschutz", "en", "/de/privacy"},
		{"/datenschutzerklaerung", "en", "/de/privacy"},
	} {
		t.Run(tt.path+" "+tt.acceptLanguage, func(t *testing.T) {
			rec := get(t, h, tt.path, tt.acceptLanguage)
			if rec.Code < 300 || rec.Code > 399 {
				t.Fatalf("status = %d, want a redirect", rec.Code)
			}
			if got := rec.Header().Get("Location"); got != tt.want {
				t.Errorf("Location = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestNoTermsPages(t *testing.T) {
	h := newTestHandler(t)
	for _, path := range []string{"/terms", "/agb", "/de/terms", "/en/terms"} {
		t.Run(path, func(t *testing.T) {
			if rec := get(t, h, path, ""); rec.Code != http.StatusNotFound {
				t.Errorf("status = %d, want 404", rec.Code)
			}
		})
	}
}

func TestEveryPageLinksTheLegalPages(t *testing.T) {
	h := newTestHandler(t)
	for _, lang := range []string{"de", "en"} {
		for _, path := range []string{"/" + lang + "/vtech", "/" + lang + "/dev", "/" + lang + "/imprint", "/" + lang + "/privacy", "/" + lang + "/nowhere"} {
			t.Run(path, func(t *testing.T) {
				body := get(t, h, path, "").Body.String()
				for _, link := range []string{`href="/` + lang + `/imprint"`, `href="/` + lang + `/privacy"`} {
					if !strings.Contains(body, link) {
						t.Errorf("page lacks %s", link)
					}
				}
			})
		}
	}
}

func TestImprintHasNoDisputeResolution(t *testing.T) {
	h := newTestHandler(t)
	for _, path := range []string{"/de/imprint", "/en/imprint"} {
		body := strings.ToLower(get(t, h, path, "").Body.String())
		for _, banned := range []string{"streitbeilegung", "dispute resolution", "ec.europa.eu/consumers/odr", "verbraucherschlichtung"} {
			if strings.Contains(body, banned) {
				t.Errorf("%s mentions %q", path, banned)
			}
		}
	}
}

// TestPrivacyDescribesThisSite pins what the policy of the real build says about the one cookie
// and about the processing of ostendorf.tech this site does not do. The text follows the
// ostendorf.tech policy, but its sentence "no cookies" and its contact form are false here.
func TestPrivacyDescribesThisSite(t *testing.T) {
	h := newTestHandler(t)
	for _, tt := range []struct {
		path    string
		want    []string
		without []string
	}{
		{
			"/de/privacy",
			[]string{"govue-language", "Besucherstatistik mit Umami", "Ratenbegrenzung", "Download der Kontaktdatei"},
			[]string{"setzt keine Cookies", "Kontaktformular", "Instagram-Beiträge"},
		},
		{
			"/en/privacy",
			[]string{"govue-language", "Visitor statistics with Umami", "Rate limiting", "Download of the contact file"},
			[]string{"sets no cookies, not even", "contact form", "Instagram posts"},
		},
	} {
		t.Run(tt.path, func(t *testing.T) {
			body := get(t, h, tt.path, "").Body.String()
			for _, want := range tt.want {
				if !strings.Contains(body, want) {
					t.Errorf("body lacks %q", want)
				}
			}
			for _, banned := range tt.without {
				if strings.Contains(body, banned) {
					t.Errorf("body has %q", banned)
				}
			}
		})
	}
}

// TestStatusesOfTheSmokeTest pins the statuses scripts/smoke-test-image.sh asserts against
// the running image, so the script and the server cannot drift apart unseen.
func TestStatusesOfTheSmokeTest(t *testing.T) {
	h := newTestHandler(t)
	for _, tt := range []struct {
		path string
		want int
	}{
		{"/", http.StatusFound},
		{"/de/", http.StatusMovedPermanently},
		{"/en/", http.StatusMovedPermanently},
		{"/de/vtech", http.StatusOK},
		{"/en/dev", http.StatusOK},
		{"/en/imprint", http.StatusOK},
		{"/de/privacy", http.StatusOK},
		{"/imprint", http.StatusFound},
		{"/contact.vcf", http.StatusOK},
		{"/nowhere", http.StatusNotFound},
		{"/index.html", http.StatusNotFound},
		{"/metrics", http.StatusNotFound},
	} {
		t.Run(tt.path, func(t *testing.T) {
			if rec := get(t, h, tt.path, ""); rec.Code != tt.want {
				t.Errorf("status = %d, want %d", rec.Code, tt.want)
			}
		})
	}
}

// TestThemeColorTagsOfTheRealBuild checks the served pages: each profile and legal page carries
// the pair of its own bars, and the 404 page keeps the site pair.
func TestThemeColorTagsOfTheRealBuild(t *testing.T) {
	h := newTestHandler(t)
	tag := func(color, media string) string {
		return `<meta name="theme-color" content="` + color + `" media="(prefers-color-scheme: ` + media + `)">`
	}
	for _, tt := range []struct {
		path        string
		code        int
		light, dark string
	}{
		{"/de/vtech", http.StatusOK, vtechThemeColors.Light, vtechThemeColors.Dark},
		{"/en/vtech", http.StatusOK, vtechThemeColors.Light, vtechThemeColors.Dark},
		{"/de/dev", http.StatusOK, devThemeColors.Light, devThemeColors.Dark},
		{"/en/dev", http.StatusOK, devThemeColors.Light, devThemeColors.Dark},
		{"/de/imprint", http.StatusOK, legalThemeColors.Light, legalThemeColors.Dark},
		{"/en/imprint", http.StatusOK, legalThemeColors.Light, legalThemeColors.Dark},
		{"/de/privacy", http.StatusOK, legalThemeColors.Light, legalThemeColors.Dark},
		{"/en/privacy", http.StatusOK, legalThemeColors.Light, legalThemeColors.Dark},
		{"/de/nowhere", http.StatusNotFound, themeColorLight, themeColorDark},
	} {
		t.Run(tt.path, func(t *testing.T) {
			rec := get(t, h, tt.path, "")
			if rec.Code != tt.code {
				t.Fatalf("status = %d, want %d", rec.Code, tt.code)
			}
			body := rec.Body.String()
			for _, want := range []string{tag(tt.light, "light"), tag(tt.dark, "dark")} {
				if !strings.Contains(body, want) {
					t.Errorf("%s lacks %s", tt.path, want)
				}
			}
			if n := strings.Count(body, `<meta name="theme-color"`); n != 2 {
				t.Errorf("%s has %d theme-color tags, want 2", tt.path, n)
			}
		})
	}
}

func TestContactDownload(t *testing.T) {
	h := newTestHandler(t)
	rec := get(t, h, "/contact.vcf", "")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	if got := rec.Header().Get("Content-Type"); !strings.HasPrefix(got, "text/vcard") {
		t.Errorf("Content-Type = %q", got)
	}
	if got := rec.Header().Get("Content-Disposition"); !strings.Contains(got, vcfFilename) {
		t.Errorf("Content-Disposition = %q", got)
	}
	if !strings.HasPrefix(rec.Body.String(), "BEGIN:VCARD\r\nVERSION:3.0\r\n") {
		t.Errorf("body does not start as a vCard 3.0: %q", rec.Body.String())
	}
}
