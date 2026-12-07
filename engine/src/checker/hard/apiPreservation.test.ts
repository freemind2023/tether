import { test } from "node:test";
import assert from "node:assert/strict";
import { checkApiPreservation } from "./apiPreservation.js";
import type { Contract } from "../../contract/schema.js";

function contractWith(primitives: Contract["primitives"]): Contract {
  return { id: "c1", sourceRequest: "req", primitives, confirmedByUser: true, createdAt: new Date().toISOString() };
}

test("checkApiPreservation flags a removed exported function", () => {
  const contract = contractWith([{ type: "preserve_api", description: "keep public API", targets: ["src/api.ts"] }]);
  const findings = checkApiPreservation(contract, {
    "src/api.ts": {
      before: "function foo(a) { return a; }\nfunction bar(b) { return b; }\n",
      after: "function foo(a) { return a; }\n",
    },
  });
  assert.equal(findings.length, 1);
  assert.equal(findings[0]!.verdict, "violates");
  assert.match(findings[0]!.explanation, /bar/);
});

test("checkApiPreservation conforms when signatures are unchanged or only added to", () => {
  const contract = contractWith([{ type: "preserve_api", description: "keep public API", targets: ["src/api.ts"] }]);
  const findings = checkApiPreservation(contract, {
    "src/api.ts": {
      before: "function foo(a) { return a; }\n",
      after: "function foo(a) { return a; }\nfunction baz(c) { return c; }\n",
    },
  });
  assert.equal(findings.length, 1);
  assert.equal(findings[0]!.verdict, "conforms");
});

test("checkApiPreservation ignores files outside the target globs", () => {
  const contract = contractWith([{ type: "preserve_api", description: "keep public API", targets: ["src/api.ts"] }]);
  const findings = checkApiPreservation(contract, {
    "src/other.ts": { before: "function a() {}", after: "" },
  });
  assert.deepEqual(findings, []);
});

test("checkApiPreservation returns nothing when contract has no preserve_api primitive", () => {
  const contract = contractWith([{ type: "allowed_files", description: "x", targets: ["src/**"] }]);
  assert.deepEqual(checkApiPreservation(contract, {}), []);
});
