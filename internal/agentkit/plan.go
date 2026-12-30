package agentkit

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"strings"
)

const begin = "<!-- agentkit:begin -->"
const end = "<!-- agentkit:end -->"
const StateFile = ".agentkit/state.json"
const maxFile = 2 << 20

type State struct {
	Version int               `json:"version"`
	Profile Profile           `json:"profile"`
	Files   map[string]string `json:"files"`
}
type Change struct {
	Path   string `json:"path"`
	Action string `json:"action"`
	Reason string `json:"reason,omitempty"`
	Before []byte `json:"-"`
	After  []byte `json:"-"`
}
type Plan struct {
	Project Project  `json:"project"`
	Changes []Change `json:"changes"`
}

func digest(b []byte) string { h := sha256.Sum256(b); return hex.EncodeToString(h[:]) }

func safePath(root, rel string) (string, error) {
	if !filepath.IsLocal(rel) || filepath.Clean(rel) != rel {
		return "", fmt.Errorf("unsafe relative path: %s", rel)
	}
	cur := root
	for _, part := range strings.Split(rel, string(filepath.Separator)) {
		cur = filepath.Join(cur, part)
		st, err := os.Lstat(cur)
		if errors.Is(err, os.ErrNotExist) {
			continue
		}
		if err != nil {
			return "", err
		}
		if st.Mode()&os.ModeSymlink != 0 {
			return "", fmt.Errorf("refusing symlink: %s", rel)
		}
	}
	return cur, nil
}
func readRegular(path string) ([]byte, error) {
	st, err := os.Lstat(path)
	if err != nil {
		return nil, err
	}
	if !st.Mode().IsRegular() || st.Size() > maxFile {
		return nil, fmt.Errorf("not a regular file or exceeds limit: %s", path)
	}
	return os.ReadFile(path)
}
func createExclusive(path string, b []byte) error {
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	_, err = f.Write(b)
	closeErr := f.Close()
	if err != nil {
		return err
	}
	return closeErr
}
func ReadState(root string) (State, error) {
	var s State
	b, err := readProject(root, StateFile)
	if err != nil {
		return s, err
	}
	if err = json.Unmarshal(b, &s); err != nil {
		return s, err
	}
	if s.Version != 1 || s.Files == nil {
		return s, fmt.Errorf("unsupported state manifest")
	}
	return s, s.Profile.Validate()
}

func render(p Profile, project Project) map[string][]byte {
	files := map[string][]byte{}
	var b strings.Builder
	b.WriteString("## AgentKit workflow\n\nProfile: " + p.Name + "\n\nDetected stack: " + strings.Join(project.Stacks, ", ") + ".\n\n### Engineering rules\n")
	for _, rule := range p.Rules {
		b.WriteString("- " + rule + "\n")
	}
	b.WriteString("\n### Verification commands\n")
	if len(project.Commands) == 0 {
		b.WriteString("- Confirm appropriate project commands before running anything.\n")
	}
	for _, cmd := range project.Commands {
		b.WriteString("- `" + cmd + "`\n")
	}
	for _, warning := range project.Warnings {
		b.WriteString("- Note: " + warning + "\n")
	}
	if slices.Contains(p.Agents, "codex") {
		b.WriteString("\nCodex skills are available under `.agents/skills/`.\n")
	}
	files["AGENTS.md"] = []byte(b.String())
	if slices.Contains(p.Agents, "claude") {
		files["CLAUDE.md"] = []byte("@AGENTS.md\n\nUse the shared project workflow above.\n")
	}
	if slices.Contains(p.Agents, "cursor") {
		files[".cursor/rules/agentkit.mdc"] = []byte("---\ndescription: AgentKit project workflow\nalwaysApply: true\n---\n\nFollow the repository's `AGENTS.md` workflow. Read it before editing.\n")
	}
	for _, agent := range p.Agents {
		dir := map[string]string{"claude": ".claude/skills", "codex": ".agents/skills", "cursor": ".cursor/skills"}[agent]
		for _, skill := range p.Skills {
			var body string
			switch skill {
			case "verify-change":
				body = "---\nname: verify-change\ndescription: Verify an implementation through project tests and a real entry point before claiming completion.\n---\n\nRead AGENTS.md. Inspect the diff. Run relevant documented checks, reproduce the affected user flow, and report command output and remaining failures. Never remove coverage to make a test pass.\n"
			case "feature-workflow":
				body = "---\nname: feature-workflow\ndescription: Implement a small scoped feature with tests and an independently reviewable pull request.\n---\n\nInspect git status and existing PRs. Preserve unrelated changes. Plan a narrow feature, implement, test, then create a meaningful Conventional Commit. Open a PR where authorized; do not merge or deploy without approval.\n"
			}
			files[dir+"/"+skill+"/SKILL.md"] = []byte(body)
		}
	}
	return files
}
func isBlock(path string) bool { return path == "AGENTS.md" || path == "CLAUDE.md" }
func block(b []byte) []byte    { return []byte(begin + "\n" + string(b) + end + "\n") }
func findBlock(b []byte) (int, int, error) {
	x := bytes.Index(b, []byte(begin))
	y := bytes.Index(b, []byte(end))
	if x < 0 && y < 0 {
		return -1, -1, nil
	}
	if x < 0 || y < x || bytes.Count(b, []byte(begin)) != 1 || bytes.Count(b, []byte(end)) != 1 {
		return -1, -1, fmt.Errorf("malformed or duplicate managed blocks")
	}
	y += len(end)
	if y < len(b) && b[y] == '\n' {
		y++
	}
	return x, y, nil
}

// BuildPlan performs a read-only preflight. Existing unrelated markdown remains intact.
// Existing dedicated generated files are only updated when their saved hashes match.
func BuildPlan(root string, p Profile) (Plan, error) {
	out := Plan{Project: Detect(root)}
	if err := p.Validate(); err != nil {
		return out, err
	}
	old, err := ReadState(root)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return out, fmt.Errorf("read state: %w", err)
	}
	if old.Version != 0 {
		for _, a := range old.Profile.Agents {
			if !slices.Contains(p.Agents, a) {
				return out, fmt.Errorf("removing agents is not supported in v1; retain %s", a)
			}
		}
		for _, s := range old.Profile.Skills {
			if !slices.Contains(p.Skills, s) {
				return out, fmt.Errorf("removing skills is not supported in v1; retain %s", s)
			}
		}
	}
	rendered := render(p, out.Project)
	next := State{1, p, map[string]string{}}
	paths := make([]string, 0, len(rendered))
	for path := range rendered {
		paths = append(paths, path)
	}
	sort.Strings(paths)
	for _, path := range paths {
		desired := rendered[path]
		c := Change{Path: path, After: desired}
		before, e := readProject(root, path)
		missing := errors.Is(e, os.ErrNotExist)
		if e != nil && !missing {
			c.Action = "conflict"
			c.Reason = e.Error()
			out.Changes = append(out.Changes, c)
			continue
		}
		c.Before = before
		previous, wasManaged := old.Files[path]
		if isBlock(path) {
			desired = block(desired)
			x, y, e := findBlock(before)
			if e != nil {
				c.Action = "conflict"
				c.Reason = e.Error()
			} else if x >= 0 {
				if !wasManaged || digest(before[x:y]) != previous {
					c.Action = "conflict"
					c.Reason = "managed block differs from saved state"
				} else {
					c.After = append(append(append([]byte{}, before[:x]...), desired...), before[y:]...)
				}
			} else if wasManaged && !missing {
				c.Action = "conflict"
				c.Reason = "managed block removed manually"
			} else {
				c.After = append([]byte{}, before...)
				if len(before) > 0 && !bytes.HasSuffix(before, []byte("\n\n")) {
					if !bytes.HasSuffix(before, []byte("\n")) {
						c.After = append(c.After, '\n')
					}
					c.After = append(c.After, '\n')
				}
				c.After = append(c.After, desired...)
			}
		} else if !missing {
			if !wasManaged {
				c.Action = "conflict"
				c.Reason = "unmanaged existing file"
			} else if digest(before) != previous {
				c.Action = "conflict"
				c.Reason = "managed file edited manually"
			}
		}
		next.Files[path] = digest(desired)
		if c.Action != "conflict" {
			switch {
			case missing:
				c.Action = "create"
			case bytes.Equal(c.Before, c.After):
				c.Action = "unchanged"
			default:
				c.Action = "update"
			}
		}
		out.Changes = append(out.Changes, c)
	}
	raw, e := json.MarshalIndent(next, "", "  ")
	if e != nil {
		return out, e
	}
	raw = append(raw, '\n')
	before, e := readProject(root, StateFile)
	c := Change{Path: StateFile, Before: before, After: raw}
	switch {
	case errors.Is(e, os.ErrNotExist):
		c.Action = "create"
	case e != nil:
		c.Action = "conflict"
		c.Reason = e.Error()
	case bytes.Equal(before, raw):
		c.Action = "unchanged"
	default:
		c.Action = "update"
	}
	out.Changes = append(out.Changes, c)
	return out, nil
}

func (p Plan) Conflicts() bool {
	for _, c := range p.Changes {
		if c.Action == "conflict" {
			return true
		}
	}
	return false
}
func (p Plan) Drift() bool {
	for _, c := range p.Changes {
		if c.Action != "unchanged" {
			return true
		}
	}
	return false
}

// Apply refuses conflicts before touching files and checks for changes since planning.
// Atomic replacements are per file, not a distributed transaction; a failed write is reported.
func Apply(root string, p Plan) error {
	if p.Conflicts() {
		return fmt.Errorf("conflicts found; no files written")
	}
	for _, c := range p.Changes {
		if c.Action == "unchanged" {
			continue
		}
		before, e := readProject(root, c.Path)
		if c.Action == "create" {
			if !errors.Is(e, os.ErrNotExist) {
				return fmt.Errorf("file appeared since planning: %s", c.Path)
			}
		} else if e != nil || !bytes.Equal(before, c.Before) {
			return fmt.Errorf("file changed since planning: %s", c.Path)
		}
	}
	for _, c := range p.Changes {
		if c.Action == "unchanged" {
			continue
		}
		dest, e := safePath(root, c.Path)
		if e != nil {
			return e
		}
		if e = os.MkdirAll(filepath.Dir(dest), 0755); e != nil {
			return e
		}
		if c.Action == "create" {
			if e = createExclusive(dest, c.After); e != nil {
				return fmt.Errorf("create %s: %w", c.Path, e)
			}
			continue
		}
		st, e := os.Stat(dest)
		if e != nil {
			return e
		}
		f, e := os.CreateTemp(filepath.Dir(dest), ".agentkit-*")
		if e != nil {
			return e
		}
		tmp := f.Name()
		_, e = f.Write(c.After)
		if e == nil {
			e = f.Chmod(st.Mode().Perm())
		}
		ce := f.Close()
		if e == nil {
			e = ce
		}
		if e == nil {
			e = os.Rename(tmp, dest)
		}
		if e != nil {
			os.Remove(tmp)
			return fmt.Errorf("update %s: %w", c.Path, e)
		}
	}
	return nil
}
