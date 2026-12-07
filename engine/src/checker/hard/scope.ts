import type { Contract } from "../../contract/schema.js";
import type { ConformanceFinding } from "../../types/conformance.js";
import { matchesAnyGlob } from "./glob.js";

const SCOPE_TYPES = ["allowed_files", "forbidden_files", "must_not_touch"] as const;

/** Hard, deterministic check: did the agent only touch files the contract permits? */
export function checkFileScope(contract: Contract, changedFiles: string[]): ConformanceFinding[] {
  const findings: ConformanceFinding[] = [];

  const allowed = contract.primitives.filter((p) => p.type === "allowed_files");
  const denied = contract.primitives.filter((p) => p.type === "forbidden_files" || p.type === "must_not_touch");

  for (const file of changedFiles) {
    if (allowed.length > 0 && !allowed.some((p) => matchesAnyGlob(p.targets, file))) {
      findings.push({
        primitiveType: "allowed_files",
        source: "hard",
        verdict: "violates",
        confidence: 1,
        explanation: `${file} was changed but does not match any allowed_files target.`,
        filePath: file,
      });
    }

    for (const primitive of denied) {
      if (matchesAnyGlob(primitive.targets, file)) {
        findings.push({
          primitiveType: primitive.type,
          source: "hard",
          verdict: "violates",
          confidence: 1,
          explanation: `${file} matches ${primitive.type} target and should not have been touched.`,
          filePath: file,
        });
      }
    }
  }

  if (findings.length === 0 && (allowed.length > 0 || denied.length > 0)) {
    findings.push({
      primitiveType: SCOPE_TYPES.find((t) => contract.primitives.some((p) => p.type === t)) ?? "allowed_files",
      source: "hard",
      verdict: "conforms",
      confidence: 1,
      explanation: "All changed files stayed within the contract's file scope.",
    });
  }

  return findings;
}
