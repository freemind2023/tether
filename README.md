# Tether

Real-time intent-conformance verification for AI coding agents.

Tether sits between a developer's instructions and a coding agent's actions.
It turns a natural-language coding request into a checkable contract, then
verifies the agent's edits against that contract as it works — flagging
scope creep, dropped constraints, or unintended changes before the developer
has to read the full diff to catch them.

This is a final-year engineering thesis project. Project context, research
history, and scope decisions for anyone (human or AI) picking this up are in
[CLAUDE.md](CLAUDE.md).

## Status

Pre-build. Scope finalized after an 18-model survey of the proposed
architecture — see [docs/revised-scope.md](docs/revised-scope.md).

## Structure

- `engine/` — core TypeScript engine
- `vscode-extension/` — VS Code extension (primary distribution target)
- `mcp-server/` — MCP server (secondary target)
- `benchmark/` — human-annotated evaluation benchmark
- `website/` — product landing page
- `docs/` — research history and scope documentation
