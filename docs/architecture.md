# Architecture and next milestones

- `cmd/agentkit`: Go standard flag parsing, command lifecycle, human and JSON results.
- `internal/agentkit/profile.go`: versioned portable profiles with allowlisted clients and skills.
- `detect.go`: bounded, read-only root manifest inspection; no inferred arbitrary shell commands are executed.
- `plan.go`: deterministic renderers, managed block/file hashes, preflight, idempotency and stale-plan checks. State is project-local.

## Decisions

1. Go stdlib first: no setup dependency beyond Go for a source build. Introduce a TUI dependency only if useful.
2. Explicit scope: no auto-changing home configs or importing personal/MCP credentials. Treat profiles as user-approved data and do not execute them.
3. Existing instructions win: preserve root prose, refuse edited managed blocks or dedicated unmanaged files rather than guessing a merge.
4. We support common manifest patterns first, not every monorepo. A doctor status validates generated files, not the model's behavior. Native clients need independent smoke tests.

## Milestones

- Interactive profile selection and explainable project detections (monorepo and Python runner discovery).
- Versioned profile library and capture/import of explicitly selected files with preview and secret checks.
- Human-readable unified diff, managed removal and reversible transaction journal/rollback.
- Verified client adapters, safe MCP environment-variable references, opt-in pinned skills from approved sources. Hooks/subagents require explicit per-capability approval.
- `doctor` checks actual agent discovery and command availability without running project code by default.
- Reproducible cross-platform builds; release only after owner approval.

Related tools: Sentry dotagents, agentsync, Agent Harness, and skills.sh. The goal is project-aware personal workflow setup with evidence and safe changes, not claiming to originate configuration synchronization.
