# AgentKit engineering instructions

AgentKit is a private, local-first Go CLI for portable, verified agent configurations. Read README.md and docs/architecture.md before editing. Keep the core deterministic and dependency-light. Protect user-authored instructions, secrets, and existing settings: dry-run first, never execute imported instructions or hooks, never silently overwrite unmanaged files, never write outside the explicit project directory. Capture only explicitly authorized portable data. Preserve machine-local credentials.

Use one isolated branch/worktree per feature, Conventional Commits, and small reviewable PRs. Run `go fmt ./...`, `go vet ./...`, `go test ./...` and `go build ./cmd/agentkit`. Test CLI behavior, not just internal helpers. Be honest about unverified integrations. Do not merge, deploy, publish, or enable billing without explicit permission.
