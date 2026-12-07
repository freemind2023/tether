import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFileScope } from "./scope.js";
import type { Contract } from "../../contract/schema.js";

function contractWith(primitives: Contract["primitives"]): Contract {
  return { id: "c1", sourceRequest: "req", primitives, confirmedByUser: true, createdAt: new Date().toISOString() };
}

test("checkFileScope flags a file outside allowed_files", () => {
  const contract = contractWith([{ type: "allowed_files", description: "only UI", targets: ["src/ui/**"] }]);
  const findings = checkFileScope(contract, ["src/ui/Button.tsx", "src/payments/charge.ts"]);
  assert.equal(findings.filter((f) => f.verdict === "violates").length, 1);
  assert.equal(findings.find((f) => f.verdict === "violates")?.filePath, "src/payments/charge.ts");
});

test("checkFileScope flags a touched forbidden_files target", () => {
  const contract = contractWith([{ type: "forbidden_files", description: "no payments", targets: ["src/payments/**"] }]);
  const findings = checkFileScope(contract, ["src/payments/charge.ts"]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]!.verdict, "violates");
});

test("checkFileScope reports conforms when nothing is out of scope", () => {
  const contract = contractWith([{ type: "allowed_files", description: "only UI", targets: ["src/ui/**"] }]);
  const findings = checkFileScope(contract, ["src/ui/Button.tsx"]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]!.verdict, "conforms");
});

test("checkFileScope returns nothing when contract has no scope primitives", () => {
  const contract = contractWith([{ type: "preserve_api", description: "x", targets: ["src/api.ts"] }]);
  assert.deepEqual(checkFileScope(contract, ["anything.ts"]), []);
});
