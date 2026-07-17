# opencode-config

Personal OpenCode configuration for a build agent, subagents, MCP documentation tools, shell formatting, language servers, and the Cyberdream theme.

## Repository layout

| Path | Purpose |
| --- | --- |
| `.opencode/plugin/single-source-of-truth.js` | OpenCode plugin that rejects newly created variant files such as `*_v2`, `*_backup`, or `*_refactored` so edits stay in the existing source of truth. |
| `opencode.json` | Main OpenCode configuration for agents, models, MCP servers, formatters, LSPs, keybinds, sharing, and theme selection. |
| `prompts/*.txt` | System prompts used by configured primary and subagents. |
| `themes/cyberdream.json` | Cyberdream color theme for OpenCode. |

## Validation

This repository has no package manager, build script, or test runner. Before committing changes, run the available checks without installing dependencies.

```sh
python -m json.tool opencode.json >/tmp/opencode.json.pretty
python -m json.tool themes/cyberdream.json >/tmp/cyberdream.json.pretty
node --check .opencode/plugin/single-source-of-truth.js
git diff --check
```

## Maintenance notes

- Keep prompt paths in `opencode.json` synchronized with files under `prompts/`.
- Keep agent tool allowlists narrow; grant only the tools an agent needs for its stated role.
- Treat files under `.opencode/plugin/` as runtime code and validate them with `node --check` after edits.
- Avoid adding generated artifacts, local caches, logs, or machine-specific secrets.
