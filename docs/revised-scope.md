# Revised Scope — Post-Survey

This is the scope decision made after running the proposed ACCORD
architecture past 18 different LLMs and finding strong convergence on the
same set of objections. See `research/` for the raw data this is based on.

## What changed and why

| Original plan | Revised plan | Why |
|---|---|---|
| Open-ended NL-to-spec extraction | Fixed taxonomy of 5-8 typed contract primitives (`allowed_files`, `forbidden_files`, `preserve_api`, `preserve_behavior`, `must_not_touch`, `dependency_constraint`, ...) | Open-ended extraction was independently flagged by 6+ models as a research-grade unsolved problem (cf. Lahiri 2026, "Intent Formalization: A Grand Challenge"). A fixed taxonomy is scoped and finishable in 10-11 weeks. |
| Dual distribution: VS Code extension + MCP server, single-click, every major agent | One host for v1 — VS Code extension (covers VS Code, Cursor, Windsurf, Cline via the shared extension platform) | Nearly every response flagged the dual-artifact, zero-config, all-agents claim as overscoped. Each agent has different extension points and permission models. |
| Real-time closed-loop auto-correction | Shadow-mode / advisory flagging (v1); closed-loop is a stretch goal only if time remains | Sarvam and A.X's responses identified a structural contradiction: true closed-loop correction requires per-agent tool-call interception, which contradicts "agent-agnostic, no per-agent config." Advisory-first avoids the failure mode where the system silently enforces a wrong contract. |
| Fully automatic spec extraction, no user review | Human-in-the-loop spec confirmation — show the extracted contract, let the user edit before the agent starts | Directly answers the "no ground truth for user intent" objection raised in nearly every response. The user becomes the ground truth. |
| Binary pass/fail conformance checking | Calibrated confidence score with abstention (system can say "uncertain, ask the user" instead of forcing a verdict) | This is the actual defensible academic contribution for RQ2 — calibration/ECE and abstention quality are measurable; a bare pass/fail is not. |
| Engine as the only deliverable | A released, human-annotated benchmark (NL request -> ground-truth contract, with seeded intent-drift mutations) as a first-class, independently citable artifact | Raised independently by 4 models (Sarvam, A.X, Poe, DeepSeek). A benchmark is durable and reusable even if the engine itself is imperfect — reviewers reward this. |
| Real-time evaluation via live human study as the primary evidence | Offline evaluation first, against pre-recorded agent diffs (e.g. SWE-bench-style traces); live human study only if time remains | De-risks the timeline. A live study needs recruiting, scheduling, and real sessions — not guaranteed to fit in 10-11 weeks alongside everything else. |

## What did NOT change

- The core mechanism: hybrid hard (symbolic/AST) + soft (calibrated LLM
  judge) checking against an extracted contract.
- The positioning: a coordination/verification layer, not a reimplementation
  of existing agent capabilities.
- The honest acknowledgment that defensibility (moat) is structurally
  modest — a verification layer is easy for an incumbent agent vendor to
  absorb. That's fine for a thesis; it would not be fine for a startup
  pitch. State this explicitly in the paper rather than avoiding it.

## Research questions, as revised

- **RQ1:** Can a fixed taxonomy of typed contract primitives be reliably
  extracted from NL coding requests, with human confirmation/editing in the
  loop, at high enough precision to be useful?
- **RQ2:** Can agent actions be checked against that contract with
  calibrated confidence (not just detection but a *measurable* uncertainty
  bound), and does the system abstain appropriately when confidence is low?
- **RQ3:** Does advisory-mode conformance checking measurably reduce
  undetected drift incidents and review time, evaluated offline against
  recorded agent sessions, compared to (a) no layer and (b) a generic
  post-hoc LLM reviewer?

## Score movement expected from this revision

Novelty and Academic Rigor should both improve meaningfully (typed
contracts + calibration + a released benchmark are concrete, checkable
contributions). Feasibility should improve significantly (single host,
narrower RQ1, offline-first evaluation). Defensibility should **not** be
expected to move much — that's a structural fact about the problem, not a
gap this revision is meant to close.
