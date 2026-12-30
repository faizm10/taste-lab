package main

import (
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"strings"

	"github.com/faizm10/agentkit/internal/agentkit"
)

const usage = `AgentKit — portable, project-aware AI coding setup

Usage:
  agentkit init [--dir PATH] [--preset standard|minimal|parallel] [--profile FILE]
                [--agents claude,codex,cursor] [--interactive|--yes] [--dry-run]
  agentkit diff [--dir PATH] [--profile FILE] [--json]
  agentkit update [--dir PATH] [--profile FILE] [--dry-run]
  agentkit doctor [--dir PATH] [--json]
  agentkit capture [--dir PATH] --out FILE
  agentkit version

No project code, hooks, install scripts, or MCP servers are executed.`

func main() {
	st, err := os.Stdin.Stat()
	terminal := err == nil && st.Mode()&os.ModeCharDevice != 0
	os.Exit(runInput(os.Args[1:], os.Stdin, os.Stdout, os.Stderr, terminal))
}
func run(args []string, out, errOut io.Writer) int {
	return runInput(args, strings.NewReader(""), out, errOut, false)
}
func runInput(args []string, in io.Reader, out, errOut io.Writer, terminal bool) int {
	fail := func(err error) int { fmt.Fprintln(errOut, "agentkit:", err); return 1 }
	if len(args) == 0 || args[0] == "help" || args[0] == "--help" || args[0] == "-h" {
		fmt.Fprintln(out, usage)
		return 0
	}
	cmd := args[0]
	if cmd == "version" {
		fmt.Fprintln(out, "agentkit 0.1.0-dev")
		return 0
	}
	if !contains([]string{"init", "diff", "update", "doctor", "capture"}, cmd) {
		return fail(fmt.Errorf("unknown command %q", cmd))
	}
	fs := flag.NewFlagSet(cmd, flag.ContinueOnError)
	fs.SetOutput(errOut)
	dir := fs.String("dir", ".", "project directory")
	profile := fs.String("profile", "", "portable JSON profile")
	agents := fs.String("agents", "", "comma-separated agents")
	dry := fs.Bool("dry-run", false, "preview only")
	asJSON := fs.Bool("json", false, "JSON results")
	output := fs.String("out", "", "capture output file")
	preset := fs.String("preset", "", "built-in workflow preset")
	interactive := fs.Bool("interactive", false, "guided setup")
	yes := fs.Bool("yes", false, "skip interactive confirmation")
	if err := fs.Parse(args[1:]); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return 0
		}
		return 2
	}
	if fs.NArg() != 0 {
		return fail(fmt.Errorf("unexpected arguments: %v", fs.Args()))
	}
	if cmd == "capture" && (*profile != "" || *agents != "" || *dry || *asJSON) || cmd != "capture" && *output != "" || cmd == "doctor" && (*profile != "" || *agents != "" || *dry) {
		return fail(fmt.Errorf("flags not supported by %s", cmd))
	}
	if (*interactive || *yes || *preset != "") && cmd != "init" {
		return fail(fmt.Errorf("--interactive, --yes and --preset are init-only"))
	}
	if *interactive && (*yes || *asJSON || *dry || *agents != "") {
		return fail(fmt.Errorf("--interactive cannot be combined with --yes, --json, --dry-run, or --agents"))
	}
	if *preset != "" && *profile != "" {
		return fail(fmt.Errorf("choose --preset or --profile, not both"))
	}
	root, e := agentkit.Root(*dir)
	if e != nil {
		return fail(e)
	}
	state, e := agentkit.ReadState(root)
	if e != nil && !errors.Is(e, os.ErrNotExist) {
		return fail(e)
	}
	hasState := e == nil
	if cmd == "capture" {
		if *output == "" {
			return fail(fmt.Errorf("--out is required"))
		}
		if !hasState {
			return fail(fmt.Errorf("initialize a project before capturing a portable profile"))
		}
		if e := agentkit.WriteProfile(*output, state.Profile); e != nil {
			return fail(e)
		}
		fmt.Fprintf(out, "Saved portable profile to %s (no project files or credentials copied).\n", *output)
		return 0
	}
	if (cmd == "doctor" || cmd == "update") && !hasState {
		return fail(fmt.Errorf("project is not initialized; run agentkit init"))
	}
	p := agentkit.DefaultProfile()
	if hasState {
		p = state.Profile
	}
	if *preset != "" {
		p, e = agentkit.Preset(*preset)
		if e != nil {
			return fail(e)
		}
	}
	if *profile != "" {
		p, e = agentkit.ReadProfile(*profile)
		if e != nil {
			return fail(e)
		}
	}
	if *agents != "" {
		p.Agents = nil
		for _, a := range strings.Split(*agents, ",") {
			p.Agents = append(p.Agents, strings.TrimSpace(a))
		}
	}
	var w *wizard
	useWizard := cmd == "init" && (*interactive || terminal && !hasState && !*yes && !*dry && !*asJSON && *agents == "" && *profile == "" && *preset == "")
	if useWizard {
		w = newWizard(in, out)
		p, e = w.choose(p, agentkit.Detect(root), hasState || *profile != "" || *preset != "")
		if errors.Is(e, io.EOF) {
			fmt.Fprintln(out, "Setup cancelled; no files written.")
			return 0
		}
		if e != nil {
			return fail(e)
		}
	}
	plan, e := agentkit.BuildPlan(root, p)
	if e != nil {
		return fail(e)
	}
	if *asJSON {
		if e = json.NewEncoder(out).Encode(plan); e != nil {
			return fail(e)
		}
	} else {
		fmt.Fprintf(out, "Stack: %s\n", strings.Join(plan.Project.Stacks, ", "))
		for _, c := range plan.Changes {
			if c.Action == "unchanged" && cmd != "doctor" {
				continue
			}
			fmt.Fprintf(out, "%-10s %s", c.Action, c.Path)
			if c.Reason != "" {
				fmt.Fprint(out, ": ", c.Reason)
			}
			fmt.Fprintln(out)
		}
		for _, w := range plan.Project.Warnings {
			fmt.Fprintln(out, "note:", w)
		}
	}
	if plan.Conflicts() {
		return fail(fmt.Errorf("resolve conflicts before applying; no files written"))
	}
	if cmd == "doctor" {
		if plan.Drift() {
			return fail(fmt.Errorf("setup has drift; run agentkit diff then update"))
		}
		if !*asJSON {
			fmt.Fprintln(out, "AgentKit files are current; project scripts were not executed.")
		}
		return 0
	}
	if cmd == "diff" || *dry {
		return 0
	}
	if w != nil {
		ok, err := w.confirm()
		if errors.Is(err, io.EOF) || err == nil && !ok {
			fmt.Fprintln(out, "Setup cancelled; no files written.")
			return 0
		}
		if err != nil {
			return fail(err)
		}
	}
	if e = agentkit.Apply(root, plan); e != nil {
		return fail(e)
	}
	if !*asJSON {
		fmt.Fprintln(out, "Setup applied. Review the generated files before starting an agent.")
	}
	return 0
}
func contains(ss []string, s string) bool {
	for _, v := range ss {
		if v == s {
			return true
		}
	}
	return false
}
