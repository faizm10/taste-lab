package agentkit

import (
	"encoding/json"
	"fmt"
	"path/filepath"
	"sort"
)

type Project struct {
	Stacks   []string `json:"stacks"`
	Commands []string `json:"commands"`
	Warnings []string `json:"warnings,omitempty"`
}

// Detect reads build manifests. It never runs project or package scripts.
func Detect(root string) Project {
	p := Project{}
	exists := func(name string) bool { _, err := readProject(root, name); return err == nil }
	if exists("go.mod") {
		p.Stacks = append(p.Stacks, "Go")
		p.Commands = append(p.Commands, "go test ./...", "go vet ./...", "go build ./...")
	}
	if exists("Cargo.toml") {
		p.Stacks = append(p.Stacks, "Rust")
		p.Commands = append(p.Commands, "cargo test", "cargo check")
	}
	if exists("pyproject.toml") || exists("requirements.txt") {
		p.Stacks = append(p.Stacks, "Python")
		p.Warnings = append(p.Warnings, "Confirm the Python test runner from project documentation; no command inferred.")
	}
	if raw, err := readProject(root, "package.json"); err == nil {
		var pkg struct {
			Scripts         map[string]string `json:"scripts"`
			Dependencies    map[string]string `json:"dependencies"`
			DevDependencies map[string]string `json:"devDependencies"`
			PackageManager  string            `json:"packageManager"`
		}
		if err := json.Unmarshal(raw, &pkg); err != nil {
			p.Warnings = append(p.Warnings, "Could not parse package.json; verify scripts manually.")
		} else {
			stack := "JavaScript / TypeScript"
			if pkg.Dependencies["next"] != "" || pkg.DevDependencies["next"] != "" {
				stack = "Next.js"
			} else if pkg.Dependencies["react"] != "" {
				stack = "React"
			}
			p.Stacks = append(p.Stacks, stack)
			pm := "npm"
			for _, candidate := range []struct{ file, name string }{{"pnpm-lock.yaml", "pnpm"}, {"yarn.lock", "yarn"}, {"bun.lock", "bun"}, {"bun.lockb", "bun"}} {
				if exists(candidate.file) {
					pm = candidate.name
					break
				}
			}
			for _, candidate := range []string{"npm", "pnpm", "yarn", "bun"} {
				if len(pkg.PackageManager) > len(candidate) && pkg.PackageManager[:len(candidate)+1] == candidate+"@" {
					pm = candidate
					break
				}
			}
			for _, key := range []string{"lint", "typecheck", "test", "test:unit", "test:e2e", "build"} {
				if pkg.Scripts[key] != "" {
					p.Commands = append(p.Commands, fmt.Sprintf("%s run %s", pm, key))
				}
			}
		}
	}
	if len(p.Stacks) == 0 {
		p.Stacks = []string{"Unknown"}
		p.Warnings = append(p.Warnings, "No supported root manifest found. Confirm commands before coding.")
	}
	sort.Strings(p.Stacks)
	return p
}

func readProject(root, path string) ([]byte, error) {
	full, err := safePath(root, path)
	if err != nil {
		return nil, err
	}
	return readRegular(filepath.Clean(full))
}
