# Agent Notes

- Keep filters deterministic and provider-free by default.
- Always preserve the raw output path when wrapping a command.
- stdout is data, stderr is logs, and `--json` emits one-line envelopes.
- Do not add LLM dependencies to V1 filters.
