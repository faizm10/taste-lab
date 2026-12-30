package agentkit

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func put(t *testing.T, root, path, content string) {
	t.Helper()
	f := filepath.Join(root, path)
	if e := os.MkdirAll(filepath.Dir(f), 0755); e != nil {
		t.Fatal(e)
	}
	if e := os.WriteFile(f, []byte(content), 0600); e != nil {
		t.Fatal(e)
	}
}
func get(t *testing.T, root, path string) string {
	t.Helper()
	b, e := os.ReadFile(filepath.Join(root, path))
	if e != nil {
		t.Fatal(e)
	}
	return string(b)
}
func apply(t *testing.T, root string, p Profile) {
	t.Helper()
	plan, e := BuildPlan(root, p)
	if e != nil {
		t.Fatal(e)
	}
	if e = Apply(root, plan); e != nil {
		t.Fatal(e)
	}
}
func TestGoProjectAndExistingInstructions(t *testing.T) {
	root := t.TempDir()
	put(t, root, "go.mod", "module example.com/demo\n")
	put(t, root, "AGENTS.md", "# Existing rules\nKeep this.\n")
	p := DefaultProfile()
	plan, e := BuildPlan(root, p)
	if e != nil {
		t.Fatal(e)
	}
	if plan.Conflicts() {
		t.Fatalf("unexpected conflict: %+v", plan)
	}
	if _, e = os.Stat(filepath.Join(root, StateFile)); !os.IsNotExist(e) {
		t.Fatal("plan wrote state")
	}
	if e = Apply(root, plan); e != nil {
		t.Fatal(e)
	}
	if got := get(t, root, "AGENTS.md"); !strings.Contains(got, "Keep this.") || !strings.Contains(got, "go test ./...") {
		t.Fatal(got)
	}
	for _, path := range []string{"CLAUDE.md", ".cursor/rules/agentkit.mdc", ".agents/skills/verify-change/SKILL.md", ".claude/skills/verify-change/SKILL.md"} {
		get(t, root, path)
	}
	again, e := BuildPlan(root, p)
	if e != nil || again.Drift() {
		t.Fatalf("not idempotent: %+v %v", again, e)
	}
}
func TestUpdatePreservesLocalMarkdownAndDetectsStackChange(t *testing.T) {
	root := t.TempDir()
	put(t, root, "package.json", `{"packageManager":"pnpm@10.0.0","dependencies":{"next":"1"},"scripts":{"test":"vitest"}}`)
	p := DefaultProfile()
	apply(t, root, p)
	old := get(t, root, "AGENTS.md")
	put(t, root, "AGENTS.md", "# My rules\n\n"+old+"\n# Local note\n")
	put(t, root, "package.json", `{"packageManager":"pnpm@10.0.0","dependencies":{"next":"1"},"scripts":{"test":"vitest","build":"next build"}}`)
	apply(t, root, p)
	got := get(t, root, "AGENTS.md")
	for _, s := range []string{"# My rules", "# Local note", "pnpm run build", "Next.js"} {
		if !strings.Contains(got, s) {
			t.Fatal(s, got)
		}
	}
}
func TestConflictPreflight(t *testing.T) {
	root := t.TempDir()
	put(t, root, ".cursor/rules/agentkit.mdc", "mine")
	plan, e := BuildPlan(root, DefaultProfile())
	if e != nil || !plan.Conflicts() {
		t.Fatalf("expected conflict: %v", e)
	}
	if e = Apply(root, plan); e == nil {
		t.Fatal("overwrote conflict")
	}
	if _, e = os.Stat(filepath.Join(root, "AGENTS.md")); !os.IsNotExist(e) {
		t.Fatal("partial write")
	}
	if get(t, root, ".cursor/rules/agentkit.mdc") != "mine" {
		t.Fatal("overwritten")
	}
}
func TestManagedEditsAndStalePlan(t *testing.T) {
	root := t.TempDir()
	p := DefaultProfile()
	apply(t, root, p)
	path := ".cursor/rules/agentkit.mdc"
	put(t, root, path, "edited")
	plan, e := BuildPlan(root, p)
	if e != nil || !plan.Conflicts() {
		t.Fatal("didn't detect edit", e)
	}
	other := t.TempDir()
	plan, e = BuildPlan(other, p)
	if e != nil {
		t.Fatal(e)
	}
	put(t, other, "AGENTS.md", "appeared after plan")
	if Apply(other, plan) == nil {
		t.Fatal("stale plan applied")
	}
}
func TestSymlinkRefused(t *testing.T) {
	root := t.TempDir()
	outside := t.TempDir()
	if e := os.Symlink(outside, filepath.Join(root, ".cursor")); e != nil {
		t.Skip(e)
	}
	plan, e := BuildPlan(root, DefaultProfile())
	if e != nil || !plan.Conflicts() {
		t.Fatal("didn't detect symlink", e)
	}
	if Apply(root, plan) == nil {
		t.Fatal("symlink applied")
	}
	entries, e := os.ReadDir(outside)
	if e != nil || len(entries) != 0 {
		t.Fatal("outside write", e)
	}
}
func TestCaptureNoOverwrite(t *testing.T) {
	p := DefaultProfile()
	path := filepath.Join(t.TempDir(), "profile.json")
	if e := WriteProfile(path, p); e != nil {
		t.Fatal(e)
	}
	got, e := ReadProfile(path)
	if e != nil || got.Name != p.Name {
		t.Fatal(got, e)
	}
	if WriteProfile(path, p) == nil {
		t.Fatal("overwrote existing export")
	}
}
func TestMalformedMarkers(t *testing.T) {
	root := t.TempDir()
	put(t, root, "AGENTS.md", begin+"\nmanual unfinished")
	plan, e := BuildPlan(root, DefaultProfile())
	if e != nil || !plan.Conflicts() {
		t.Fatal("malformed markers accepted", e)
	}
}
