# AgentKit (private prototype)

One reusable development workflow for Claude Code, Codex and Cursor. AgentKit is a dependency-free Go CLI that detects project conventions from root manifests and installs a portable, reviewable setup. It does not start agents, run project scripts, or install executable plugins.

## Quick start

Requires Go 1.25+. No API key or hosted service.

```sh
go build -o bin/agentkit ./cmd/agentkit
./bin/agentkit init --dir /path/to/repo --dry-run
./bin/agentkit init --dir /path/to/repo --interactive
./bin/agentkit doctor --dir /path/to/repo
./bin/agentkit capture --dir /path/to/repo --out my-profile.json
./bin/agentkit init --dir /another/repo --profile my-profile.json
```

Running `agentkit init` in a terminal on a fresh repository opens a guided setup: select a workflow preset (standard, minimal, or parallel), choose agents, inspect the planned paths, and approve before any writes. For scripts, use `--yes`, `--preset`, and `--agents`; `--dry-run` is always read-only.

`init` generates `AGENTS.md`, a Claude import in `CLAUDE.md`, a Cursor rule, and two workflow skills in the selected clients' native locations. Select clients with `--agents claude,codex,cursor`. Root Go, Node/Next/React, Rust and Python manifests are recognized. Only declared Node scripts are suggested; Python requires manual confirmation. Repository instructions are not executed, nor are credentials read or uploaded.

| Command | Behavior |
|---|---|
| `init` | Plan and apply a profile; use `--dry-run` to preview without writes |
| `diff` | Preview planned file statuses and conflict reasons; `--json` for automation |
| `update` | Recompute setup from the saved profile and current manifests; optional `--profile` |
| `doctor` | Verify managed files and report drift (nonzero on drift); does not run tests |
| `capture --out FILE` | Export the saved portable workflow profile (not arbitrary existing files) |

Profiles are JSON and intentionally small. Edit the exported file to customize rules; verify its contents before sharing. The `standard` profile includes Conventional Commits, independent PRs, worktree ownership, test evidence and explicit approval for merges/deployments. Export/import is explicit and never overwrites an existing file.

## Safety model

AgentKit appends marked blocks to existing root markdown instructions and preserves text outside the blocks. A state manifest records hashes of managed blocks/files. Conflicting unmanaged files, modified managed blocks, unsafe symlinks, unsupported profile removals and stale plans fail the preflight before writes. Generated file replacements are atomic per file, not an all-or-nothing transaction. Do not run concurrently with an unrelated process editing the same files. Home configuration, MCP authentication, hooks, external skill installation, and arbitrary file capture are deliberately outside the initial version. No implicit commits, pushes or deployments.

## Engineering workflow

```sh
go fmt ./...
go vet ./...
go test ./...
go build ./cmd/agentkit
```

See [architecture and roadmap](docs/architecture.md). Current support is filesystem-level generation and verification; native client loading has not been tested against every installed version.
