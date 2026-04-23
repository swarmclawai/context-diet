# Context Diet

**Deterministic output compressor for AI agent context.** Context Diet shrinks noisy logs and diffs without an LLM dependency, while preserving raw output on disk.

[![npm version](https://img.shields.io/npm/v/@swarmclawai/context-diet.svg)](https://www.npmjs.com/package/@swarmclawai/context-diet)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![CI](https://github.com/swarmclawai/context-diet/actions/workflows/ci.yml/badge.svg)](https://github.com/swarmclawai/context-diet/actions/workflows/ci.yml)

## 30-second demo

```bash
npx @swarmclawai/context-diet@latest run -- pnpm test
git diff | npx @swarmclawai/context-diet@latest filter git-diff
npx @swarmclawai/context-diet@latest presets
```

## Presets

- `test-log`
- `browser-snapshot`
- `git-diff`
- `npm-audit`
- `stack-trace`

## Commands

| Command | Purpose |
|---|---|
| `context-diet run -- <command...>` | Capture raw output and print a compact summary |
| `context-diet filter <preset>` | Filter stdin with a deterministic preset |
| `context-diet presets` | List available presets |
| `context-diet mcp` | Expose `context_diet_filter` over stdio JSON-RPC |
| `context-diet help-agents` | Print the machine-readable command catalog |

Every data-returning command supports `--json`.
