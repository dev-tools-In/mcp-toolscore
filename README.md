# mcp-toolscore

[![CI](https://github.com/vjymisal0/mcp-toolscore/actions/workflows/ci.yml/badge.svg)](https://github.com/vjymisal0/mcp-toolscore/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Lighthouse for MCP servers.** Measure how many context tokens your tool definitions cost, lint them for the mistakes that make models pick the wrong tool, get a 0–100 score, and fail CI when a PR makes things worse.

```
node mcp-toolscore/bin/mcp-toolscore.js -- node dist/index.js
```

```
my-server 1.4.0  82/100 (B)
23 tools · ~9,840 tokens (estimated) · 4.9% of a 200k context, paid on every turn

  create_issue        1,212  ████████████████████
  search_code           904  ███████████████
  …

  error  update_issue: Tool has no description. [missing-description]
         ↳ Say what the tool does and when to use it. Models choose tools from this text.
  warn   list_repos: Param "org" has no description. [param-missing-description]
         ↳ Describe the format and an example value; models guess badly without one.

1 errors, 6 warnings, 0 info
```

## Why

Every MCP client loads **every tool definition into the model's context on every turn**. A bloated server costs each of your users money, eats their context window, and makes the model call the wrong tool. Nobody notices, because no one measures it. `mcp-toolscore` measures it, and gates it in CI.

## Install

`mcp-toolscore` is not on npm yet, so build it from source:

```bash
git clone https://github.com/vjymisal0/mcp-toolscore
cd mcp-toolscore
npm ci && npm run build
cd ..
```

## Usage

Run these from the folder that contains your `mcp-toolscore` clone.

```bash
# stdio server (anything after -- is the command that starts it)
node mcp-toolscore/bin/mcp-toolscore.js -- node dist/index.js
node mcp-toolscore/bin/mcp-toolscore.js -- uvx my-python-server
node mcp-toolscore/bin/mcp-toolscore.js -- npx -y @modelcontextprotocol/server-everything

# Streamable HTTP server
node mcp-toolscore/bin/mcp-toolscore.js --url http://localhost:3000/mcp -H "Authorization: Bearer $TOKEN"

# a saved tools/list result (array, {"tools": [...]}, or a JSON-RPC response)
node mcp-toolscore/bin/mcp-toolscore.js --file tools.json
```

`mcp-toolscore` only sends `initialize`, `tools/list`, `prompts/list` and `resources/list`. It **never calls your tools**.

**Zero runtime dependencies.** The build produces one bundled file.

### Gates

| Flag | Fails (exit 1) when |
|---|---|
| `--max-tokens <n>` | all tool definitions together exceed `n` tokens |
| `--min-score <n>` | score is below `n` |
| `--fail-on <level>` | any finding at `error` (default), `warn` or `info` level; `never` turns this off |

Exit codes: `0` pass · `1` gate failed · `2` usage or connection error.

### Output

| Flag | |
|---|---|
| *(default)* | colored terminal report |
| `--json` | full report as JSON |
| `--markdown` | Markdown for PR comments and job summaries |
| `--badge <path>` | also writes an SVG badge: ![badge](https://img.shields.io/badge/mcp%20score-94%20·%201.2k%20tok-4c1) |

Other flags: `--timeout <ms>` (default 30000), `--cwd <dir>`, `-H/--header "Name: value"`, `--no-color`.

## GitHub Actions

```yaml
- uses: actions/setup-node@v4
  with: { node-version: 20 }
- run: npm ci && npm run build
- uses: actions/checkout@v7
  with:
    repository: vjymisal0/mcp-toolscore
    path: mcp-toolscore
- run: npm ci && npm run build
  working-directory: mcp-toolscore
- shell: bash
  run: node mcp-toolscore/bin/mcp-toolscore.js --markdown --min-score 80 --max-tokens 8000 -- node dist/index.js | tee -a "$GITHUB_STEP_SUMMARY"
```

The report lands in the job summary, and the step fails when a gate fails. The bundled `action.yml` needs the npm package, so it does not work yet.

## Rules

| Rule | Severity | Checks |
|---|---|---|
| `missing-description` | error | tool has no description |
| `invalid-schema` | error | `inputSchema` missing, root not `"type": "object"`, or `required` names an unknown property |
| `duplicate-name` | error | two tools share a name |
| `short-description` | warn | description under 20 chars |
| `long-description` | warn | description over 1024 chars |
| `param-missing-description` | warn | a parameter (including nested ones) has no description |
| `bad-name` | warn | name not `^[a-zA-Z0-9_-]{1,64}$` |
| `large-enum` | warn | enum with more than 50 values |
| `heavy-tool` | warn | one tool costs more than 1,500 tokens |
| `too-many-tools` | warn | more than 40 tools |
| `similar-tools` | info | two descriptions overlap 80%+ (models confuse them) |

## Score

Start at 100. Each error −10, warning −3, info −1. Above 5,000 total tokens, −1 per 500 tokens (max −30). Grades: **A** ≥ 90, **B** ≥ 75, **C** ≥ 50, **F** below.

Token counts use the `o200k_base` tokenizer (bundled from `gpt-tokenizer`). Claude's tokenizer is not public, so treat numbers as close estimates, good for comparing PRs.

## Library

```ts
import { loadTools, buildReport, formatMarkdown } from 'mcp-toolscore';

const loaded = await loadTools({ kind: 'stdio', command: 'node', args: ['dist/index.js'] }, { timeoutMs: 30000 });
const report = buildReport(loaded);
console.log(report.score, report.totalTokens);
```

## License

MIT

## Support

[Sponsor this project on GitHub](https://github.com/sponsors/vjymisal0) or [buy me a coffee](https://buymeacoffee.com/vjymisal0).
