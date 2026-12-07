import { createRequire } from "node:module";
import path from "node:path";
import type Parser from "tree-sitter";

// tree-sitter native bindings are CJS-only; require() them under ESM.
const require = createRequire(import.meta.url);
const TSParser = require("tree-sitter") as typeof Parser;
const JavaScript = require("tree-sitter-javascript");
const { typescript: TypeScript, tsx: TSX } = require("tree-sitter-typescript");
const Python = require("tree-sitter-python");

export type SupportedLanguage = "javascript" | "typescript" | "tsx" | "python";

const LANGUAGE_BY_EXTENSION: Record<string, SupportedLanguage> = {
  ".js": "javascript",
  ".jsx": "javascript",
  ".mjs": "javascript",
  ".cjs": "javascript",
  ".ts": "typescript",
  ".mts": "typescript",
  ".cts": "typescript",
  ".tsx": "tsx",
  ".py": "python",
};

const GRAMMAR_BY_LANGUAGE: Record<SupportedLanguage, unknown> = {
  javascript: JavaScript,
  typescript: TypeScript,
  tsx: TSX,
  python: Python,
};

export function languageForFile(filePath: string): SupportedLanguage | undefined {
  return LANGUAGE_BY_EXTENSION[path.extname(filePath).toLowerCase()];
}

/** Parses source into an AST. Returns undefined for unsupported file types. */
export function parseFile(filePath: string, source: string): Parser.Tree | undefined {
  const language = languageForFile(filePath);
  if (!language) return undefined;

  const parser = new TSParser();
  parser.setLanguage(GRAMMAR_BY_LANGUAGE[language]);
  return parser.parse(source);
}
