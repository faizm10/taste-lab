package agentkit

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
)

// Profile is portable workflow configuration, not machine credentials.
type Profile struct {
	Version int      `json:"version"`
	Name    string   `json:"name"`
	Agents  []string `json:"agents"`
	Rules   []string `json:"rules"`
	Skills  []string `json:"skills"`
}

func DefaultProfile() Profile {
	return Profile{1, "standard", []string{"claude", "codex", "cursor"}, []string{
		"Make small, independently reviewable changes. Preserve existing conventions and unrelated work.",
		"Use Conventional Commits. Test before committing; create one pull request per feature.",
		"Use separate Git worktrees for parallel agents. Coordinate file ownership and development ports.",
		"Never merge, deploy, change secrets, or enable paid services without explicit approval.",
		"Report what was tested, what failed, and what remains unverified. Do not weaken tests to hide failures.",
	}, []string{"verify-change", "feature-workflow"}}
}

func (p Profile) Validate() error {
	if p.Version != 1 || strings.TrimSpace(p.Name) == "" {
		return fmt.Errorf("profile requires version 1 and a name")
	}
	if len(p.Agents) == 0 {
		return fmt.Errorf("select at least one agent")
	}
	seen := map[string]bool{}
	for _, a := range p.Agents {
		if !slices.Contains([]string{"claude", "codex", "cursor"}, a) || seen[a] {
			return fmt.Errorf("unsupported or duplicate agent %q", a)
		}
		seen[a] = true
	}
	seen = map[string]bool{}
	for _, s := range p.Skills {
		if !slices.Contains([]string{"verify-change", "feature-workflow"}, s) || seen[s] {
			return fmt.Errorf("unsupported or duplicate skill %q", s)
		}
		seen[s] = true
	}
	for _, r := range p.Rules {
		if strings.TrimSpace(r) == "" || strings.Contains(r, begin) || strings.Contains(r, end) {
			return fmt.Errorf("empty rule or reserved marker in profile")
		}
	}
	return nil
}

func ReadProfile(path string) (Profile, error) {
	var p Profile
	b, err := readRegular(path)
	if err != nil {
		return p, err
	}
	if err = json.Unmarshal(b, &p); err != nil {
		return p, fmt.Errorf("parse profile: %w", err)
	}
	return p, p.Validate()
}

// WriteProfile creates an explicit file; never overwrites a previous export.
func WriteProfile(path string, p Profile) error {
	if err := p.Validate(); err != nil {
		return err
	}
	b, err := json.MarshalIndent(p, "", "  ")
	if err != nil {
		return err
	}
	return createExclusive(path, append(b, '\n'))
}

func Root(path string) (string, error) {
	abs, err := filepath.Abs(path)
	if err != nil {
		return "", err
	}
	abs, err = filepath.EvalSymlinks(abs)
	if err != nil {
		return "", err
	}
	st, err := os.Stat(abs)
	if err != nil {
		return "", err
	}
	if !st.IsDir() {
		return "", fmt.Errorf("not a directory: %s", path)
	}
	return abs, nil
}

// Preset returns a fresh built-in profile. All presets preserve human control
// of commits, merges, deployments, and secrets.
func Preset(name string) (Profile, error) {
	p := DefaultProfile()
	switch name {
	case "standard":
	case "minimal":
		p.Name = name
		p.Rules = []string{"Preserve existing conventions and unrelated work. Keep changes small and test through the affected entry point.", "Report verification results honestly. Never change secrets, merge, deploy, or enable paid services without explicit approval."}
		p.Skills = []string{"verify-change"}
	case "parallel":
		p.Name = name
		p.Rules = append(p.Rules, "Check remote PRs and worktree ownership before starting. Assign exclusive file scopes and independent dev/test ports to parallel agents.", "For each handoff, record the branch, exact commit, test results, assumptions and blockers. Do not modify another agent's worktree or terminate its processes.")
	default:
		return Profile{}, fmt.Errorf("unknown preset %q (standard, minimal, parallel)", name)
	}
	return p, nil
}
