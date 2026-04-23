# Launch Drafts

## Hacker News

Title:

```text
Show HN: Context Diet - deterministic log compression for coding agents
```

Post:

```text
I built Context Diet, a provider-free CLI that compresses noisy command output into compact summaries while preserving the raw output on disk.

V1 presets cover test logs, browser snapshots, git diffs, npm audit output, and stack traces. It also exposes a tiny MCP tool named context_diet_filter.

Try:

  npx @swarmclawai/context-diet run -- pnpm test
  git diff | npx @swarmclawai/context-diet filter git-diff
```
