import type Parser from "tree-sitter";

const DECLARATION_TYPES = new Set([
  "function_declaration",
  "class_declaration",
  "method_definition",
  "function_signature",
  "function_definition", // python
  "class_definition", // python
]);

// Class-like nodes always get descended into (to reach their methods) even
// though they're also declarations themselves.
const CLASS_TYPES = new Set(["class_declaration", "class_definition"]);

// Container types worth descending into to find nested declarations (class
// bodies, export wrappers) without walking into function bodies themselves.
const CONTAINER_TYPES = new Set([
  "program",
  "module",
  "export_statement",
  "class_body",
  "block", // python class body
]);

function signatureText(node: Parser.SyntaxNode, source: string): string {
  const body = node.childForFieldName("body");
  const end = body ? body.startIndex : node.endIndex;
  return source.slice(node.startIndex, end).trim();
}

/** Extracts public-surface signatures (functions/classes/methods) for structural diffing. */
export function extractSignatures(tree: Parser.Tree, source: string): string[] {
  const signatures: string[] = [];

  function walk(node: Parser.SyntaxNode): void {
    if (DECLARATION_TYPES.has(node.type)) {
      signatures.push(signatureText(node, source));
    }
    // Descend into containers and classes (to find methods, exported
    // declarations) but not into a function's own body - nested functions
    // aren't public API.
    if (CONTAINER_TYPES.has(node.type) || CLASS_TYPES.has(node.type)) {
      for (const child of node.namedChildren) walk(child);
    }
  }

  walk(tree.rootNode);
  return signatures;
}
