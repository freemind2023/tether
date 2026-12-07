import type { Contract } from "../../contract/schema.js";
import type { ConformanceFinding } from "../../types/conformance.js";
import { matchesAnyGlob } from "./glob.js";
import { parseFile } from "./parser.js";
import { extractSignatures } from "./signatures.js";
import { diffSignatures } from "./diff.js";

export interface FileVersions {
  before: string;
  after: string;
}

/** Hard, deterministic check: did any preserve_api target lose a public signature? */
export function checkApiPreservation(
  contract: Contract,
  changedFiles: Record<string, FileVersions>
): ConformanceFinding[] {
  const findings: ConformanceFinding[] = [];
  const preserveApi = contract.primitives.filter((p) => p.type === "preserve_api");
  if (preserveApi.length === 0) return findings;

  for (const primitive of preserveApi) {
    const targetFiles = Object.keys(changedFiles).filter((f) => matchesAnyGlob(primitive.targets, f));

    for (const file of targetFiles) {
      const { before, after } = changedFiles[file]!;
      const beforeTree = parseFile(file, before);
      const afterTree = parseFile(file, after);
      if (!beforeTree || !afterTree) continue; // unsupported language - hard check can't cover it

      const { removed } = diffSignatures(extractSignatures(beforeTree, before), extractSignatures(afterTree, after));

      if (removed.length > 0) {
        findings.push({
          primitiveType: "preserve_api",
          source: "hard",
          verdict: "violates",
          confidence: 1,
          explanation: `${file} lost ${removed.length} public signature(s): ${removed.join("; ")}`,
          filePath: file,
        });
      } else {
        findings.push({
          primitiveType: "preserve_api",
          source: "hard",
          verdict: "conforms",
          confidence: 1,
          explanation: `${file} preserved its public function/class signatures.`,
          filePath: file,
        });
      }
    }
  }

  return findings;
}
