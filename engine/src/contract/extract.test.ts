import { test } from "node:test";
import assert from "node:assert/strict";
import { buildContract } from "./extract.js";

test("buildContract produces a valid Contract from extracted primitives", () => {
  const contract = buildContract("Add a login button, don't touch payments", [
    { type: "forbidden_files", description: "Do not touch payments module", targets: ["src/payments/**"] },
  ]);
  assert.equal(contract.confirmedByUser, false);
  assert.equal(contract.primitives.length, 1);
});

test("buildContract rejects primitives with an unknown type", () => {
  assert.throws(() =>
    buildContract("bad request", [
      // @ts-expect-error - deliberately invalid for the test
      { type: "not_a_real_type", description: "x", targets: [] },
    ])
  );
});
