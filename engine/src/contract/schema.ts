/**
 * Canonical contract schema, per docs/revised-scope.md: a fixed taxonomy of
 * typed contract primitives instead of open-ended NL-to-spec extraction.
 *
 * zod is the source of truth here - TS types are inferred from it, and
 * contract.schema.json (hand-mirrored for now) is what the VS Code
 * extension's human-in-loop editor and any non-TS consumer validate
 * against. If these ever drift, this file wins.
 */

import { z } from "zod";

export const CONTRACT_PRIMITIVE_TYPES = [
  "allowed_files",
  "forbidden_files",
  "preserve_api",
  "preserve_behavior",
  "must_not_touch",
  "dependency_constraint",
] as const;

export const ContractPrimitiveTypeSchema = z.enum(CONTRACT_PRIMITIVE_TYPES);

export const ContractPrimitiveSchema = z.object({
  type: ContractPrimitiveTypeSchema,
  description: z.string().min(1),
  targets: z.array(z.string()),
});

export const ContractSchema = z.object({
  id: z.string().min(1),
  sourceRequest: z.string().min(1),
  primitives: z.array(ContractPrimitiveSchema).min(1),
  confirmedByUser: z.boolean(),
  createdAt: z.string().datetime(),
});

export type ContractPrimitiveType = z.infer<typeof ContractPrimitiveTypeSchema>;
export type ContractPrimitive = z.infer<typeof ContractPrimitiveSchema>;
export type Contract = z.infer<typeof ContractSchema>;

export function parseContract(input: unknown): Contract {
  return ContractSchema.parse(input);
}

export function safeParseContract(input: unknown): z.SafeParseReturnType<unknown, Contract> {
  return ContractSchema.safeParse(input);
}
