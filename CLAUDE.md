# Tether — Project Context for AI Assistants

Read this file first in any new session. It explains what Tether is, why it
exists, what's been decided, and what's still open.

## What this is

Tether is a final-year engineering thesis project: a real-time,
intent-conformance verification layer for AI coding agents (Claude Code,
Cursor, GitHub Copilot, etc.).

**The problem it addresses:** coding agents can now edit large codebases with
minimal supervision, but developers have no way to verify an agent's actual
changes match what was asked, short of reading the entire diff by hand.
Existing tools solve adjacent problems (context compression, session memory,
code-structure retrieval, model routing) — none of them verify that agent
actions conform to the user's stated intent, in real time, as the agent works.

**The core idea:** before the agent acts, extract a lightweight, typed
contract from the user's natural-language request. As the agent edits files,
check its actions against that contract — hard/deterministic checks via
AST and diff analysis (file scope, signature preservation), soft/semantic
checks via a calibrated LLM judge — and surface violations to the developer
in real time, with a calibrated confidence score rather than a binary
pass/fail.

## How this project came to be scoped this way

The original idea ("Tether", then named ACCORD, as a broad meta-orchestrator over five separate
context-optimization tools) was abandoned after research showed every one of
those five sub-problems already has a mature, widely-adopted open-source
solution. See [docs/research/original-research.md](docs/research/original-research.md)
for that history — useful context, not the current plan.

The idea then pivoted to the intent-conformance engine described above. To
stress-test it before committing months of work, **18 different LLMs** (GPT,
Claude, Gemini, Grok, DeepSeek, Qwen, Kimi, Mistral, GLM, Poe, Reka, Cohere,
Jais, A.X, Sarvam, SEA-LION, Falcon, OLMo) were independently asked to rate it
on novelty, defensibility, academic rigor, and feasibility, and to name prior
art. Full methodology and raw responses: [docs/research/survey-prompt.md](docs/research/survey-prompt.md),
raw collected answers in [docs/research/aitools-raw.txt](docs/research/aitools-raw.txt),
and the scored spreadsheet in [docs/research/ACCORD_LLM_Survey.xlsx](docs/research/ACCORD_LLM_Survey.xlsx).

**What converged across the 18 responses (3+ models independently agreeing):**
1. Open-ended NL-to-spec extraction (as originally scoped) is a research-grade
   unsolved problem, not a term-project subroutine.
2. The "single-click setup across every coding agent" distribution plan is
   overscoped for a 10-11 week timeline — each agent has different extension
   points, permission models, and hook systems.
3. Real-time closed-loop auto-correction and full agent-agnosticism are in
   structural tension with each other — you can't fully have both.
4. There is real, citable prior art (SpecRover, Intent Formalization/Lahiri
   2026, SWE-bench, Guardrails AI, Reflexion, JML/Design by Contract, and
   more — see the survey responses for the full list per model). The novelty
   claim must be positioned precisely, not asserted broadly.
5. The most defensible research contribution is a released, human-annotated
   benchmark (NL request → ground-truth contract, with seeded drift
   mutations) plus a calibrated uncertainty framework — not the engine alone.

**Full revised scope (see [docs/revised-scope.md](docs/revised-scope.md) for
the complete reasoning):**
- Fixed taxonomy of 5-8 typed contract primitives (`allowed_files`,
  `forbidden_files`, `preserve_api`, `preserve_behavior`, `must_not_touch`,
  etc.) instead of open-ended spec extraction.
- One host/platform for v1 (VS Code extension, most likely — decide before
  starting the extension work), not dual VS Code + MCP simultaneous delivery.
- Shadow-mode / advisory flagging first — no automatic closed-loop
  correction in v1.
- Human-in-the-loop spec confirmation: show the user the extracted contract,
  let them edit it before the agent starts. This is what makes "conformance"
  measurable instead of an assumption.
- Calibrated confidence + abstention (say "not sure" instead of forcing a
  binary verdict) — this is the actual academic contribution for RQ2.
- A released, human-annotated benchmark is a first-class deliverable, not an
  afterthought.
- Offline evaluation first (against pre-recorded agent diffs, e.g.
  SWE-bench-style traces) before attempting any live human study.

## Tech stack decisions

- **Core engine:** TypeScript/Node.js — shared between the VS Code extension
  and any MCP server, so logic isn't duplicated across targets.
- **Spec extraction / semantic judge:** Claude API (Anthropic SDK).
- **Symbolic/hard-rule checking:** `tree-sitter` for AST-level structural
  diffing; `simple-git`/`isomorphic-git` for reading actual diffs.
- **Local state:** SQLite via `better-sqlite3` — no need for a real database.
- **VS Code extension:** standard VS Code Extension API — status bar item,
  webview sidebar panel (live event stream + spec checklist), inline text
  editor decorations on flagged edits. No emojis anywhere in the UI — keep it
  formal (VS Code's codicon set for icons, not emoji).
- **Distribution:** VS Code Marketplace + OpenVSX for the extension (covers
  VS Code, Cursor, Windsurf, Cline — all built on the VS Code extension
  platform). MCP server as an npm package is a secondary/stretch target, not
  the v1 focus, per the survey consensus above.
- **Evaluation/benchmark harness:** Python (`pandas`, `scipy`) — separate
  from the shipped product, used only to generate thesis results.

## Where things live in this folder

```
08_Tether/
  CLAUDE.md              — this file
  README.md              — human-facing project overview
  Tether_Build_Tracker.xlsx — daily build tracker (task, phase, status)
  docs/
    revised-scope.md      — the full post-survey scope decision and reasoning
    research/              — research history, survey prompt, raw responses, scored sheet
                              (raw files still named ACCORD_* — historical record, not renamed)
  engine/                 — core TypeScript engine (contract schema, checker, calibration)
  vscode-extension/       — the VS Code extension
  mcp-server/             — MCP server (secondary/stretch target)
  benchmark/              — human-annotated benchmark dataset + generation scripts
  website/                — product landing page for freemindconsult.com/tether (or subdomain)
```

## Model access (decided)

Tether tries `vscode.lm` first on session start, so users with an active
GitHub Copilot subscription in VS Code get zero-config activation — no key
prompt. If no model is available via `vscode.lm` (no Copilot), Tether falls
back to a one-time lightweight prompt for a user-supplied Anthropic API key
(BYOK), rather than requiring a key up front for everyone. Do not claim
Tether works key-free for Cursor or Claude.ai/Claude Code subscribers —
those platforms don't expose their session/auth to third-party extensions;
this is a platform limitation, not a scoping choice.

## Working conventions

- No emojis in code, UI, or docs — keep everything formal.
- Don't claim "works with every coding agent" anywhere in code comments,
  docs, or UI copy — the survey consensus was explicit that this is
  overscoped; scope claims to what's actually shipped.
- When adding prior-art citations or novelty claims to the thesis/paper,
  cross-check against `docs/research/aitools-raw.txt` first — it's the
  record of what's already been surfaced, so claims don't contradict
  research already gathered.
