package main

import (
	"bufio"
	"fmt"
	"io"
	"strconv"
	"strings"

	"github.com/faizm10/agentkit/internal/agentkit"
)

// A line-oriented wizard works in terminal multiplexers and over SSH, without
// terminal control sequences or a UI dependency. Input is never executed.
type wizard struct {
	scanner *bufio.Scanner
	out     io.Writer
}

func newWizard(in io.Reader, out io.Writer) *wizard { return &wizard{bufio.NewScanner(in), out} }
func (w *wizard) ask(prompt string) (string, error) {
	fmt.Fprint(w.out, prompt)
	if !w.scanner.Scan() {
		if err := w.scanner.Err(); err != nil {
			return "", err
		}
		return "", io.EOF
	}
	return strings.TrimSpace(w.scanner.Text()), nil
}
func (w *wizard) choose(p agentkit.Profile, project agentkit.Project, custom bool) (agentkit.Profile, error) {
	fmt.Fprintln(w.out, "\n  AgentKit / project setup\n  ────────────────────────")
	fmt.Fprintf(w.out, "  Detected: %s\n", strings.Join(project.Stacks, ", "))
	if !custom {
		fmt.Fprintln(w.out, "\n  Choose workflow:\n    1  Standard — tests, small PRs, Conventional Commits\n    2  Minimal  — concise rules and verification\n    3  Parallel — explicit worktree and handoff rules")
		for {
			s, e := w.ask("  Workflow [1]: ")
			if e != nil {
				return p, e
			}
			if s == "" {
				s = "1"
			}
			n, e := strconv.Atoi(s)
			if e == nil && n >= 1 && n <= 3 {
				p, _ = agentkit.Preset([]string{"standard", "minimal", "parallel"}[n-1])
				break
			}
			fmt.Fprintln(w.out, "  Enter 1, 2 or 3.")
		}
	} else {
		fmt.Fprintf(w.out, "  Profile: %s\n", p.Name)
	}
	fmt.Fprintln(w.out, "\n  Supported clients: claude, codex, cursor")
	for {
		s, e := w.ask("  Agents, comma-separated [" + strings.Join(p.Agents, ",") + "]: ")
		if e != nil {
			return p, e
		}
		if s != "" {
			candidate := p
			candidate.Agents = nil
			for _, a := range strings.Split(s, ",") {
				candidate.Agents = append(candidate.Agents, strings.TrimSpace(a))
			}
			if e := candidate.Validate(); e != nil {
				fmt.Fprintln(w.out, "  "+e.Error())
				continue
			}
			p = candidate
		}
		break
	}
	return p, p.Validate()
}
func (w *wizard) confirm() (bool, error) {
	for {
		s, e := w.ask("\n  Apply this setup? [y/N]: ")
		if e != nil {
			return false, e
		}
		switch strings.ToLower(s) {
		case "y", "yes":
			return true, nil
		case "", "n", "no":
			return false, nil
		default:
			fmt.Fprintln(w.out, "  Enter y or n.")
		}
	}
}
