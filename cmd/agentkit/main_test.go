package main

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestCLIJourney(t *testing.T) {
	root := t.TempDir()
	var out, errOut bytes.Buffer
	call := func(code int, args ...string) {
		t.Helper()
		out.Reset()
		errOut.Reset()
		if got := run(args, &out, &errOut); got != code {
			t.Fatalf("%v exit %d want %d: %s %s", args, got, code, out.String(), errOut.String())
		}
	}
	if e := os.WriteFile(filepath.Join(root, "go.mod"), []byte("module example.com/sample\n"), 0600); e != nil {
		t.Fatal(e)
	}
	call(0, "init", "--dir", root, "--dry-run")
	if _, e := os.Stat(filepath.Join(root, "AGENTS.md")); !os.IsNotExist(e) {
		t.Fatal("dry run wrote")
	}
	call(0, "init", "--dir", root, "--agents", "codex,claude")
	call(0, "doctor", "--dir", root)
	profile := filepath.Join(t.TempDir(), "profile.json")
	call(0, "capture", "--dir", root, "--out", profile)
	other := t.TempDir()
	call(0, "init", "--dir", other, "--profile", profile)
	call(0, "doctor", "--dir", other, "--json")
	if !strings.Contains(out.String(), `"unchanged"`) {
		t.Fatal(out.String())
	}
	call(1, "capture", "--dir", root, "--out", profile)
	call(1, "init", "--dir", other, "--agents", "codex")
	call(1, "doctor", "--dir", t.TempDir())
}

func TestInteractiveOnboarding(t *testing.T) {
	for _, tc := range []struct {
		name, input string
		wantWrite   bool
	}{{"apply", "2\nclaude\ny\n", true}, {"decline", "1\ncodex\nn\n", false}, {"eof", "1\ncodex\n", false}, {"invalid retry", "9\n3\nunknown\ncursor\ny\n", true}} {
		t.Run(tc.name, func(t *testing.T) {
			root := t.TempDir()
			var out, errOut bytes.Buffer
			code := runInput([]string{"init", "--dir", root, "--interactive"}, strings.NewReader(tc.input), &out, &errOut, false)
			if code != 0 {
				t.Fatal(code, errOut.String())
			}
			_, e := os.Stat(filepath.Join(root, "AGENTS.md"))
			if tc.wantWrite != (e == nil) {
				t.Fatal("unexpected write state", e, out.String())
			}
			if tc.name == "apply" {
				b, e := os.ReadFile(filepath.Join(root, "AGENTS.md"))
				if e != nil || !strings.Contains(string(b), "Profile: minimal") {
					t.Fatal(string(b), e)
				}
				if _, e := os.Stat(filepath.Join(root, ".agents/skills")); !os.IsNotExist(e) {
					t.Fatal("unselected agent installed")
				}
			}
		})
	}
}
func TestPresetWithNonInteractive(t *testing.T) {
	root := t.TempDir()
	var out, errOut bytes.Buffer
	if code := run([]string{"init", "--dir", root, "--preset", "parallel", "--agents", "codex", "--yes"}, &out, &errOut); code != 0 {
		t.Fatal(code, errOut.String())
	}
	b, e := os.ReadFile(filepath.Join(root, "AGENTS.md"))
	if e != nil || !strings.Contains(string(b), "exact commit") {
		t.Fatal(string(b), e)
	}
}
