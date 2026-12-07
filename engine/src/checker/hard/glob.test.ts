import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesGlob } from "./glob.js";

test("matchesGlob: ** matches any depth", () => {
  assert.ok(matchesGlob("src/payments/**", "src/payments/deep/charge.ts"));
  assert.ok(matchesGlob("src/payments/**", "src/payments/charge.ts"));
  assert.ok(!matchesGlob("src/payments/**", "src/ui/charge.ts"));
});

test("matchesGlob: * does not cross directory boundaries", () => {
  assert.ok(matchesGlob("src/*.ts", "src/index.ts"));
  assert.ok(!matchesGlob("src/*.ts", "src/nested/index.ts"));
});

test("matchesGlob: exact path with no wildcard", () => {
  assert.ok(matchesGlob("src/api.ts", "src/api.ts"));
  assert.ok(!matchesGlob("src/api.ts", "src/api2.ts"));
});
