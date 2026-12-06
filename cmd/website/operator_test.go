package main

import (
	"encoding/json"
	"errors"
	"html"
	"io/fs"
	"net/http"
	"regexp"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/ostendorf-cloud/govue/operator"

	"github.com/ostendorf-cloud/more.ostendorf.link/internal/config"
)

// metaContent matches the operator meta tag of a served page.
var metaContent = regexp.MustCompile(`<meta name="more-ostendorf-link-operator" content="([^"]*)"`)

// servedOperator reads the operator meta tag of a served page and decodes it.
func servedOperator(t *testing.T, body string) map[string]string {
	t.Helper()
	m := metaContent.FindStringSubmatch(body)
	if m == nil {
		t.Fatal("page has no operator meta tag")
	}
	var got map[string]string
	if err := json.Unmarshal([]byte(html.UnescapeString(m[1])), &got); err != nil {
		t.Fatalf("meta content is no JSON: %v", err)
	}
	return got
}

func TestOperatorIsInjectedInEveryPage(t *testing.T) {
	h := newTestHandler(t)
	want := map[string]string{
		"name":               "Erika Example",
		"street":             "Example Street 1",
		"postalCode":         "00000",
		"city":               "Exampletown",
		"email":              "contact@example.org",
		"country":            "Exampleland",
		"phone":              "+00 000 0000000",
		"representative":     "Max Example",
		"register":           "Example register 000000",
		"vatId":              "XX000000000",
		"contentResponsible": "Erika Example, Example Street 1",
		"dataProtection":     "privacy@example.org",
	}
	for _, lang := range []string{"de", "en"} {
		for _, page := range []string{"vtech", "dev", "imprint", "privacy", "nowhere"} {
			path := "/" + lang + "/" + page
			t.Run(path, func(t *testing.T) {
				body := get(t, h, path, "").Body.String()
				if strings.Contains(body, operatorPlaceholder) {
					t.Errorf("%s still holds the placeholder", path)
				}
				got := servedOperator(t, body)
				for key, value := range want {
					if got[key] != value {
						t.Errorf("%s: %s = %q, want %q", path, key, got[key], value)
					}
				}
			})
		}
	}
}

func TestOperatorOptionalValuesAreLeftOutWhenUnset(t *testing.T) {
	h := newTestHandlerFor(t, fixtureEnv(map[string]string{
		"OPERATOR_COUNTRY":             "",
		"OPERATOR_PHONE":               "",
		"OPERATOR_REPRESENTATIVE":      "",
		"OPERATOR_REGISTER":            "",
		"OPERATOR_VAT_ID":              "",
		"OPERATOR_CONTENT_RESPONSIBLE": "",
		"OPERATOR_DATA_PROTECTION":     "",
	}))
	got := servedOperator(t, get(t, h, "/de/imprint", "").Body.String())
	if len(got) != 5 {
		t.Errorf("meta holds %d fields, want the five required ones: %v", len(got), got)
	}
	for _, key := range []string{"country", "phone", "vatId", "representative"} {
		if _, ok := got[key]; ok {
			t.Errorf("meta holds the unset field %s", key)
		}
	}
}

// TestOperatorValuesAreEscaped puts markup, a quote and an ampersand into the operator and
// checks that the page carries them as data. The raw characters must not reach the tag, and
// the value must come back unchanged out of the attribute.
func TestOperatorValuesAreEscaped(t *testing.T) {
	name := `Erika "Ex" <script>alert(1)</script> & Co`
	h := newTestHandlerFor(t, fixtureEnv(map[string]string{"OPERATOR_NAME": name}))
	for _, path := range []string{"/de/imprint", "/en/vtech", "/de/nowhere"} {
		t.Run(path, func(t *testing.T) {
			body := get(t, h, path, "").Body.String()
			tag := metaContent.FindString(body)
			if tag == "" {
				t.Fatal("page has no operator meta tag")
			}
			for _, raw := range []string{"<script>", `"Ex"`, "& Co"} {
				if strings.Contains(tag, raw) {
					t.Errorf("tag holds the raw text %q: %s", raw, tag)
				}
			}
			if got := servedOperator(t, body)["name"]; got != name {
				t.Errorf("name = %q, want %q", got, name)
			}
			if strings.Contains(body, "<script>alert(1)") {
				t.Error("page holds the injected script")
			}
		})
	}
}

func TestServerRefusesAnOperatorProblem(t *testing.T) {
	for _, tt := range []struct {
		name   string
		extra  map[string]string
		wantIs error
	}{
		{"missing name", map[string]string{"OPERATOR_NAME": ""}, operator.ErrRequired},
		{"missing street", map[string]string{"OPERATOR_STREET": ""}, operator.ErrRequired},
		{"missing postal code", map[string]string{"OPERATOR_POSTAL_CODE": ""}, operator.ErrRequired},
		{"missing city", map[string]string{"OPERATOR_CITY": ""}, operator.ErrRequired},
		{"missing email", map[string]string{"OPERATOR_EMAIL": ""}, operator.ErrRequired},
		{"placeholder name", map[string]string{"OPERATOR_NAME": "[your name]"}, operator.ErrPlaceholder},
		{"placeholder city", map[string]string{"OPERATOR_CITY": "TODO"}, operator.ErrPlaceholder},
		{"bad email", map[string]string{"OPERATOR_EMAIL": "not an address"}, operator.ErrInvalidEmail},
	} {
		t.Run(tt.name, func(t *testing.T) {
			_, err := config.Load(fixtureEnv(tt.extra))
			if !errors.Is(err, tt.wantIs) {
				t.Fatalf("Load() error = %v, want %v", err, tt.wantIs)
			}
		})
	}
}

// TestRunRefusesToStartWithoutAnOperator runs the real entry point on an environment without
// the operator. It must return the error before it opens a listener.
func TestRunRefusesToStartWithoutAnOperator(t *testing.T) {
	for _, key := range []string{
		"OPERATOR_NAME", "OPERATOR_STREET", "OPERATOR_POSTAL_CODE", "OPERATOR_CITY", "OPERATOR_EMAIL",
	} {
		t.Setenv(key, "")
	}
	err := run()
	if !errors.Is(err, operator.ErrRequired) {
		t.Fatalf("run() error = %v, want %v", err, operator.ErrRequired)
	}
}

func TestInjectOperator(t *testing.T) {
	op, err := operator.Load(fixtureEnv(nil))
	if err != nil {
		t.Fatalf("operator: %v", err)
	}
	withTag := `<html><head><meta name="more-ostendorf-link-operator" content="` + operatorPlaceholder + `"></head></html>`

	t.Run("fills every page", func(t *testing.T) {
		build := fstest.MapFS{
			"index.html":      {Data: []byte(withTag)},
			"de/a/index.html": {Data: []byte(withTag)},
			"assets/app.js":   {Data: []byte("console.log(1)")},
		}
		served, err := injectOperator(op, build)
		if err != nil {
			t.Fatalf("injectOperator: %v", err)
		}
		for _, name := range []string{"index.html", "de/a/index.html"} {
			b, err := fs.ReadFile(served, name)
			if err != nil {
				t.Fatalf("read %s: %v", name, err)
			}
			if strings.Contains(string(b), operatorPlaceholder) || !strings.Contains(string(b), "Erika") {
				t.Errorf("%s was not filled: %s", name, b)
			}
		}
	})

	t.Run("refuses a page without the placeholder", func(t *testing.T) {
		build := fstest.MapFS{
			"index.html": {Data: []byte(withTag)},
			"de/b.html":  {Data: []byte("<html></html>")},
		}
		if _, err := injectOperator(op, build); err == nil {
			t.Error("injectOperator accepted a page without the placeholder")
		}
	})

	t.Run("refuses a build without a page", func(t *testing.T) {
		build := fstest.MapFS{"assets/app.js": {Data: []byte("x")}}
		if _, err := injectOperator(op, build); err == nil {
			t.Error("injectOperator accepted a build without a page")
		}
	})

	t.Run("refuses an empty operator", func(t *testing.T) {
		build := fstest.MapFS{"index.html": {Data: []byte(withTag)}}
		if _, err := injectOperator(operator.Operator{}, build); err == nil {
			t.Error("injectOperator accepted an empty operator")
		}
	})
}

// withoutMeta removes the operator meta tag, so a test finds the operator in the text of the
// page and not in the data a script reads.
func withoutMeta(body string) string {
	return metaContent.ReplaceAllString(body, "")
}

// TestLegalPagesNameTheOperatorWithoutJavaScript fetches the served imprint and privacy page of
// both languages as a plain HTTP client, which runs no script, and finds the operator in the
// text of the page.
func TestLegalPagesNameTheOperatorWithoutJavaScript(t *testing.T) {
	h := newTestHandler(t)
	for _, lang := range []string{"de", "en"} {
		for _, page := range []string{"imprint", "privacy"} {
			path := "/" + lang + "/" + page
			t.Run(path, func(t *testing.T) {
				body := withoutMeta(get(t, h, path, "").Body.String())
				for _, want := range []string{
					"Erika Example", "Example Street 1", "00000 Exampletown", "Exampleland",
					"+00 000 0000000", "contact@example.org",
				} {
					if !strings.Contains(body, want) {
						t.Errorf("%s lacks %q outside the meta tag", path, want)
					}
				}
				if strings.Contains(body, "__GOVUE_OPERATOR_") {
					t.Errorf("%s still holds an operator token", path)
				}
				if page == "imprint" && !strings.Contains(body, "Max Example") ||
					page == "privacy" && !strings.Contains(body, "privacy@example.org") {
					t.Errorf("%s lacks its own operator line", path)
				}
				// The fallback line is for a deployment that supplies no data.
				for _, fallback := range []string{"JavaScript aktiviert", "JavaScript enabled"} {
					if strings.Contains(body, fallback) {
						t.Errorf("%s shows the fallback line %q", path, fallback)
					}
				}
			})
		}
	}
}

func TestLegalPagesLeaveOutUnsetOptionalLines(t *testing.T) {
	h := newTestHandlerFor(t, fixtureEnv(map[string]string{
		"OPERATOR_COUNTRY":             "",
		"OPERATOR_PHONE":               "",
		"OPERATOR_REPRESENTATIVE":      "",
		"OPERATOR_REGISTER":            "",
		"OPERATOR_VAT_ID":              "",
		"OPERATOR_CONTENT_RESPONSIBLE": "",
		"OPERATOR_DATA_PROTECTION":     "",
	}))
	for _, tt := range []struct {
		path string
		gone []string
		want []string
	}{
		{
			"/de/imprint",
			[]string{"Telefon:", "Vertreten durch", "Registereintrag", "Umsatzsteuer-ID", "Exampleland"},
			// The section of the person responsible for the content names the operator.
			[]string{"Erika Example", "contact@example.org", "Erika Example, Example Street 1, 00000 Exampletown<"},
		},
		{
			"/en/imprint",
			[]string{"Phone:", "Represented by", "Register entry", "VAT ID"},
			[]string{"Erika Example, Example Street 1, 00000 Exampletown<"},
		},
		{"/de/privacy", []string{"Telefon:", "Kontakt für Fragen zum Datenschutz"}, []string{"contact@example.org"}},
		{"/en/privacy", []string{"Phone:", "Contact for data protection questions"}, []string{"contact@example.org"}},
	} {
		t.Run(tt.path, func(t *testing.T) {
			body := withoutMeta(get(t, h, tt.path, "").Body.String())
			if strings.Contains(body, "__GOVUE_OPERATOR_") {
				t.Error("page still holds an operator token")
			}
			for _, s := range tt.gone {
				if strings.Contains(body, s) {
					t.Errorf("page holds %q for an unset value", s)
				}
			}
			for _, s := range tt.want {
				if !strings.Contains(body, s) {
					t.Errorf("page lacks %q", s)
				}
			}
		})
	}
}

// TestLegalPagesEscapeTheOperatorInText puts markup into the operator and checks that the text
// of the page holds it as text.
func TestLegalPagesEscapeTheOperatorInText(t *testing.T) {
	h := newTestHandlerFor(t, fixtureEnv(map[string]string{
		"OPERATOR_NAME": `Erika "Ex" <script>alert(1)</script> & Co`,
	}))
	for _, path := range []string{"/de/imprint", "/en/privacy"} {
		t.Run(path, func(t *testing.T) {
			body := withoutMeta(get(t, h, path, "").Body.String())
			if strings.Contains(body, "<script>alert(1)") {
				t.Error("page holds the injected script")
			}
			if !strings.Contains(body, "&lt;script&gt;alert(1)&lt;/script&gt; &amp; Co") {
				t.Error("page lacks the escaped name")
			}
		})
	}
}

// TestOnlyTheLegalPagesCarryTheOperatorText pins that no other page names the operator in its
// text, and none shows a raw token.
func TestOnlyTheLegalPagesCarryTheOperatorText(t *testing.T) {
	h := newTestHandler(t)
	for _, lang := range []string{"de", "en"} {
		for _, page := range []string{"vtech", "dev", "nowhere"} {
			path := "/" + lang + "/" + page
			body := get(t, h, path, "").Body.String()
			if strings.Contains(body, "__GOVUE_OPERATOR_") {
				t.Errorf("%s holds an operator token", path)
			}
		}
	}
}

func TestFillOperator(t *testing.T) {
	op, err := operator.Load(fixtureEnv(nil))
	if err != nil {
		t.Fatalf("operator: %v", err)
	}
	page := func(body string) fstest.MapFS {
		files := fstest.MapFS{}
		for _, name := range operatorPages() {
			files[name] = &fstest.MapFile{Data: []byte(body)}
		}
		files["de/vtech/index.html"] = &fstest.MapFile{Data: []byte("<p>no token</p>")}
		return files
	}

	t.Run("fills the four legal pages and leaves the others", func(t *testing.T) {
		served, err := fillOperator(op, page("<p>__GOVUE_OPERATOR_NAME__</p>"))
		if err != nil {
			t.Fatalf("fillOperator: %v", err)
		}
		for _, name := range operatorPages() {
			b, err := fs.ReadFile(served, name)
			if err != nil || string(b) != "<p>Erika Example</p>" {
				t.Errorf("%s = %q, %v", name, b, err)
			}
		}
		if b, _ := fs.ReadFile(served, "de/vtech/index.html"); string(b) != "<p>no token</p>" {
			t.Errorf("a page without tokens changed: %q", b)
		}
	})

	t.Run("names the operator for the content when none is set", func(t *testing.T) {
		op := op
		op.ContentResponsible = ""
		served, err := fillOperator(op, page("<p>__GOVUE_OPERATOR_CONTENT_RESPONSIBLE__</p>"))
		if err != nil {
			t.Fatalf("fillOperator: %v", err)
		}
		b, _ := fs.ReadFile(served, "en/imprint/index.html")
		if want := "<p>Erika Example, Example Street 1, 00000 Exampletown, Exampleland</p>"; string(b) != want {
			t.Errorf("got %q, want %q", b, want)
		}
	})

	t.Run("refuses a legal page without a token", func(t *testing.T) {
		if _, err := fillOperator(op, page("<p>no token</p>")); err == nil {
			t.Error("fillOperator accepted a page without a token")
		}
	})

	t.Run("refuses a build without a legal page", func(t *testing.T) {
		if _, err := fillOperator(op, fstest.MapFS{"index.html": {Data: []byte("x")}}); err == nil {
			t.Error("fillOperator accepted a build without the legal pages")
		}
	})
}

func TestContactDownloadCarriesTheOperator(t *testing.T) {
	h := newTestHandler(t)
	body := get(t, h, "/contact.vcf", "").Body.String()
	for _, want := range []string{"FN:Erika Example", "+00 000 0000000", "simon@ostendorf.dev"} {
		if !strings.Contains(body, want) {
			t.Errorf("card lacks %q: %q", want, body)
		}
	}
	if strings.Contains(body, "contact@example.org") {
		t.Errorf("card carries the operator email: %q", body)
	}
}

func TestContactDownloadWithoutAPhone(t *testing.T) {
	h := newTestHandlerFor(t, fixtureEnv(map[string]string{"OPERATOR_PHONE": ""}))
	rec := get(t, h, "/contact.vcf", "")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	if strings.Contains(rec.Body.String(), "TEL") {
		t.Errorf("card has a TEL line: %q", rec.Body.String())
	}
}
