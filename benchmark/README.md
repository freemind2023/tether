# Benchmark

Human-annotated benchmark: NL coding requests paired with ground-truth
contracts, plus seeded intent-drift mutations for evaluating detection.
This is a first-class research deliverable, not test fixtures — see
`../docs/revised-scope.md`.

Ground-truth labeling must be done independently of the engine under test
to avoid circular evaluation — do not use the engine itself to generate
labels for its own benchmark.
