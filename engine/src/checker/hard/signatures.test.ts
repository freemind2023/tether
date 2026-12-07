import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFile } from "./parser.js";
import { extractSignatures } from "./signatures.js";
import { diffSignatures } from "./diff.js";

test("extractSignatures finds top-level function + class methods in JS", () => {
  const source = `function foo(a, b) { return a + b; }\nclass Bar {\n  baz(x) { return x; }\n}\n`;
  const tree = parseFile("test.js", source)!;
  const sigs = extractSignatures(tree, source);
  assert.equal(sigs.length, 3);
  assert.ok(sigs.some((s) => s.startsWith("function foo(a, b)")));
  assert.ok(sigs.some((s) => s.startsWith("class Bar")));
  assert.ok(sigs.some((s) => s.startsWith("baz(x)")));
});

test("extractSignatures does not descend into function bodies", () => {
  const source = `function outer() {\n  function inner() {}\n}\n`;
  const tree = parseFile("test.js", source)!;
  const sigs = extractSignatures(tree, source);
  assert.equal(sigs.length, 1);
});

test("extractSignatures works on Python", () => {
  const source = `def foo(a, b):\n    return a + b\n\nclass Bar:\n    def baz(self, x):\n        return x\n`;
  const tree = parseFile("test.py", source)!;
  const sigs = extractSignatures(tree, source);
  assert.ok(sigs.some((s) => s.startsWith("def foo(a, b)")));
  assert.ok(sigs.some((s) => s.startsWith("class Bar")));
  assert.ok(sigs.some((s) => s.startsWith("def baz(self, x)")));
});

test("parseFile returns undefined for unsupported extensions", () => {
  assert.equal(parseFile("readme.md", "# hi"), undefined);
});

test("diffSignatures reports added and removed", () => {
  const result = diffSignatures(["function foo()", "function bar()"], ["function foo()", "function baz()"]);
  assert.deepEqual(result.added, ["function baz()"]);
  assert.deepEqual(result.removed, ["function bar()"]);
});
