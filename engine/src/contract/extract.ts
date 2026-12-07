import type Anthropic from "@anthropic-ai/sdk";
import { randomUUID } from "node:crypto";
import { CONTRACT_PRIMITIVE_TYPES, parseContract, type Contract, type ContractPrimitive } from "./schema.js";

const MODEL = "claude-sonnet-4-5";

const EXTRACT_TOOL = {
  name: "emit_contract",
  description: "Emit the typed contract primitives implied by the developer's request.",
  input_schema: {
    type: "object" as const,
    properties: {
      primitives: {
        type: "array",
        items: {
          type: "object",
          properties: {
            type: { type: "string", enum: CONTRACT_PRIMITIVE_TYPES },
            description: { type: "string" },
            targets: { type: "array", items: { type: "string" } },
          },
          required: ["type", "description", "targets"],
        },
      },
    },
    required: ["primitives"],
  },
};

/** Pure - builds a validated Contract from extracted primitives. No network, easy to test. */
export function buildContract(sourceRequest: string, primitives: ContractPrimitive[]): Contract {
  return parseContract({
    id: randomUUID(),
    sourceRequest,
    primitives,
    confirmedByUser: false,
    createdAt: new Date().toISOString(),
  });
}

/** Calls Claude to extract contract primitives from a natural-language coding request. */
export async function extractContract(client: Anthropic, sourceRequest: string): Promise<Contract> {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    tools: [EXTRACT_TOOL],
    tool_choice: { type: "tool", name: "emit_contract" },
    messages: [{ role: "user", content: sourceRequest }],
  });

  const toolUse = response.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Claude did not return the emit_contract tool call.");
  }

  const { primitives } = toolUse.input as { primitives: ContractPrimitive[] };
  return buildContract(sourceRequest, primitives);
}
