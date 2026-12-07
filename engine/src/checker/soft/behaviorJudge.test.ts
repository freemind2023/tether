import { test } from "node:test";
import assert from "node:assert/strict";
import { buildJudgeFinding } from "./behaviorJudge.js";

test("buildJudgeFinding maps judge output to a ConformanceFinding", () => {
  const finding = buildJudgeFinding("preserve_behavior", "src/checkout.ts", {
    verdict: "violates",
    confidence: 0.82,
    explanation: "Discount is no longer applied before tax.",
  });
  assert.equal(finding.source, "soft");
  assert.equal(finding.verdict, "violates");
  assert.equal(finding.confidence, 0.82);
  assert.equal(finding.filePath, "src/checkout.ts");
});

test("buildJudgeFinding clamps confidence into [0, 1]", () => {
  const high = buildJudgeFinding("preserve_behavior", "f.ts", { verdict: "conforms", confidence: 1.5, explanation: "x" });
  const low = buildJudgeFinding("preserve_behavior", "f.ts", { verdict: "abstain", confidence: -0.3, explanation: "x" });
  assert.equal(high.confidence, 1);
  assert.equal(low.confidence, 0);
});
