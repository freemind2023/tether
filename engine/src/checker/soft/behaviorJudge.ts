import type Anthropic from "@anthropic-ai/sdk";
import type { Contract } from "../../contract/schema.js";
import type { ConformanceFinding, Verdict } from "../../types/conformance.js";
import { matchesAnyGlob } from "../hard/glob.js";
import type { FileVersions } from "../hard/apiPreservation.js";

const MODEL = "claude-sonnet-4-5";
const VERDICTS = ["conforms", "violates", "abstain"] as const;

const JUDGE_TOOL = {
  name: "emit_judgement",
  description: "Judge whether the diff preserves the described behavior.",
  input_schema: {
    type: "object" as const,
    properties: {
      verdict: { type: "string", enum: VERDICTS },
      confidence: { type: "number", description: "0.0 (no idea) to 1.0 (certain)" },
      explanation: { type: "string" },
    },
    required: ["verdict", "confidence", "explanation"],
  },
};

interface JudgeOutput {
  verdict: Verdict;
  confidence: number;
  explanation: string;
}

/** Pure - turns a raw judge tool call into a ConformanceFinding. Easy to test without the network. */
export function buildJudgeFinding(primitiveType: string, filePath: string, output: JudgeOutput): ConformanceFinding {
  return {
    primitiveType,
    source: "soft",
    verdict: output.verdict,
    confidence: Math.max(0, Math.min(1, output.confidence)),
    explanation: output.explanation,
    filePath,
  };
}

function buildPrompt(description: string, before: string, after: string): string {
  return [
    `Constraint: ${description}`,
    "",
    "Before:",
    "```",
    before,
    "```",
    "",
    "After:",
    "```",
    after,
    "```",
    "",
    "Does the diff preserve the constraint above? If you cannot tell with reasonable confidence, use verdict 'abstain' rather than guessing.",
  ].join("\n");
}

async function judgeOne(client: Anthropic, description: string, before: string, after: string): Promise<JudgeOutput> {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 512,
    tools: [JUDGE_TOOL],
    tool_choice: { type: "tool", name: "emit_judgement" },
    messages: [{ role: "user", content: buildPrompt(description, before, after) }],
  });

  const toolUse = response.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Claude did not return the emit_judgement tool call.");
  }
  return toolUse.input as JudgeOutput;
}

/** Soft, semantic check: does each preserve_behavior target still behave as described? */
export async function judgeBehaviorPreservation(
  client: Anthropic,
  contract: Contract,
  changedFiles: Record<string, FileVersions>
): Promise<ConformanceFinding[]> {
  const primitives = contract.primitives.filter((p) => p.type === "preserve_behavior");
  if (primitives.length === 0) return [];

  const findings: ConformanceFinding[] = [];
  for (const primitive of primitives) {
    const targetFiles = Object.keys(changedFiles).filter((f) => matchesAnyGlob(primitive.targets, f));
    for (const file of targetFiles) {
      const { before, after } = changedFiles[file]!;
      const output = await judgeOne(client, primitive.description, before, after);
      findings.push(buildJudgeFinding(primitive.type, file, output));
    }
  }
  return findings;
}
