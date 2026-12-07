# LLM Survey Prompt — ACCORD / Intent-Conformance Engine

Paste the block below **verbatim** into each of the ~30 LLMs. Don't paraphrase —
keeping it identical is what makes the responses comparable across models and
loggable into one sheet.

---

```
I'm a final-year engineering student proposing a research project for my thesis.
I want brutally honest, structured feedback — not encouragement. Answer in the
EXACT format requested at the end so I can log your response in a comparison
sheet alongside 20-30 other AI models.

PROJECT IDEA:
As AI coding agents (Claude Code, Cursor, GitHub Copilot, etc.) become autonomous
enough to edit large codebases with minimal supervision, developers currently
have no way to verify that an agent's actual changes match what was actually
asked, without manually reading the entire diff. Existing tools solve adjacent
problems (context compression, session memory, code-structure retrieval, model
routing) but none of them verify that agent actions conform to the user's
stated intent in real time.

PROPOSED SYSTEM:
A real-time, agent-agnostic "intent-conformance engine" that:
1. Extracts a lightweight, semi-formal spec from the user's natural-language
   coding request (invariants, "must not touch X," "must preserve behavior Y,"
   preconditions/postconditions) — not a full formal spec, just a checkable
   contract.
2. Splits that spec into (a) hard symbolic constraints checked deterministically
   via AST/diff analysis (e.g. file scope, signature preservation) and
   (b) soft semantic constraints checked probabilistically via an LLM judge
   with a calibrated confidence score.
3. Monitors the coding agent's tool calls and diffs as it works, continuously
   checking them against that spec, and feeds violations back into the agent's
   next turn as a correction signal (closed loop, not just a post-hoc flag).
4. Works underneath any coding agent by observing tool calls/diffs, not by
   modifying the agent itself — deliberately vendor-neutral, since a
   verification layer owned by the same vendor as the agent it's checking is
   less trustworthy (self-grading problem).
5. Ships as two artifacts sharing one core engine: a VS Code extension
   (covering VS Code, Cursor, Windsurf, and Cline, since these all run on the
   VS Code extension platform) and an MCP server (covering Claude Code and
   other MCP-compatible agents) — installable with a single click or a single
   command, with no manual per-agent configuration. The VS Code extension
   surfaces a live status bar indicator, a sidebar panel showing the active
   spec and a real-time event stream of checks as they happen, and inline
   editor decorations on flagged edits, so the developer has continuous
   visibility into what is being checked and why, rather than a silent
   background process.

RESEARCH QUESTIONS I'M TESTING:
RQ1: Can NL task descriptions be reliably decomposed into checkable micro-specs
     with high precision/recall against human-annotated ground truth?
RQ2: Can agent actions be checked against that spec in real time with low
     false-positive/false-negative rates, and can uncertainty in the extracted
     spec itself be formally bounded or calibrated?
RQ3: Does this layer measurably reduce undetected drift incidents and review
     time, compared to (a) no layer and (b) a generic post-hoc LLM code
     reviewer?

RATE THIS IDEA on each of the following, as a score from 1-10:
1. Novelty vs prior art (1 = this already exists, 10 = unprecedented)
2. Defensibility / moat (1 = trivially absorbed by incumbents like
   Anthropic/OpenAI/Cursor within one product cycle, 10 = structurally hard
   for incumbents to replicate)
3. Academic rigor potential (1 = not a real research contribution,
   10 = top-tier venue worthy)
4. Feasibility within a 10-11 week student timeline (1 = impossible,
   10 = easily done)
5. Overall score (1-10), weighted toward feasibility + novelty

THEN ANSWER SPECIFICALLY:
- Prior work / existing tools or papers that overlap with this — name actual
  ones, don't say "check similar tools"
- Single biggest risk that could kill this project
- One specific addition that would most increase the score
- Is the "one core engine, two install artifacts (VS Code extension and MCP
  server), single-click setup across all major coding agents" distribution
  plan realistic within a 10-11 week student timeline, or overscoped
- Verdict: Pursue as-is / Pursue with modification / Abandon

OUTPUT FORMAT — fill exactly, so I can paste your answer into a spreadsheet row:

Model name:
Novelty (1-10):
Defensibility (1-10):
Academic rigor (1-10):
Feasibility (1-10):
Overall (1-10):
Prior work cited:
Biggest risk:
Suggested addition:
Distribution plan realistic (Yes/No/Partially):
Verdict:
One-line summary:
```

---

## Usage notes
- Paste identically into every tool — no edits, so scores are comparable.
- Copy each model's filled-in output block straight into the tracker sheet
  (`llm_survey_tracker.csv`) — one row per model.
- If a model refuses to give numeric scores, ask once: "Give your best-estimate
  numeric scores anyway, even if uncertain — I need them for a comparison
  table." Note in the sheet if it still refuses.
- Pay most attention to **prior work named by 3+ models independently** — that
  convergence is the real signal on novelty, more than any single score.
