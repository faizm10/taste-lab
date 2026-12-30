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
