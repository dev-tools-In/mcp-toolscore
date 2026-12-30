# Changelog

## 0.2.0

- A server or file with no tools now fails with the new `no-tools` error and scores 0. It used to score 100, so a broken server could pass CI.
- The GitHub Action runs `mcp-toolscore@0.2.0` by default.

## 0.1.2

- Fixed the GitHub Action stopping before it wrote its report and outputs when a limit failed.
- Fixed an error when a tool definition contains text such as `<|endoftext|>`. It is now counted as plain text.
- The GitHub Action runs `mcp-toolscore@0.1.2` by default.

## 0.1.1

- Requires Node 20 or later.
- Updated the bundled `cross-spawn` to 8.0.0.
- The GitHub Action runs `mcp-toolscore@0.1.1` by default.
- Fixed the Action's `tokens` output, which was empty for servers with one tool.
- The repository moved to `dev-tools-In/mcp-toolscore`. Links and workflows that use the old address still work.
- The npm package includes the changelog.

## 0.1.0

- Initial release: score MCP server tool definitions 0-100, estimate the context tokens they cost, lint tool quality, and fail CI past a token or score budget. Ships a CLI, a JavaScript API and a GitHub Action.
