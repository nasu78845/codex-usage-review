import { z } from "zod";

export const RefModel = z.enum([
  "GPT_5_5",
  "GPT_5_4",
  "GPT_5_4_MINI",
  "GPT_5_CODEX",
  "CODEX_AUTO_PREVIEW",
  "OTHER",
  "UNKNOWN",
]);
export type RefModel = z.infer<typeof RefModel>;

export const FindingSeverity = z.enum(["INFO", "WARN", "HIGH"]);
export type FindingSeverity = z.infer<typeof FindingSeverity>;

export const FindingCode = z.enum([
  "HIGH_TOTAL_TOKENS",
  "INPUT_HEAVY",
  "OUTPUT_HEAVY",
  "UNKNOWN_MODEL",
  "NO_FINDINGS",
]);
export type FindingCode = z.infer<typeof FindingCode>;

export const UsageSource = z.enum(["daily", "session", "unknown"]);
export type UsageSource = z.infer<typeof UsageSource>;

export const ALLOWED_USAGE_ITEM_KEYS = [
  "source",
  "date",
  "rawModel",
  "refModel",
  "inputTokens",
  "outputTokens",
  "totalTokens",
  "sessionHash",
  "projectHash",
] as const;

export const ALLOWED_FINDING_KEYS = [
  "code",
  "severity",
  "date",
  "rawModel",
  "refSessionHash",
  "projectHash",
  "refModel",
  "inputTokens",
  "outputTokens",
  "totalTokens",
  "value",
  "threshold",
] as const;

export const UsageItemSchema = z
  .object({
    source: UsageSource,
    date: z.string(),
    rawModel: z.string(),
    refModel: RefModel,
    inputTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative(),
    totalTokens: z.number().int().nonnegative(),
    sessionHash: z.string(),
    projectHash: z.string(),
  })
  .strict();
export type UsageItem = z.infer<typeof UsageItemSchema>;

export const FindingSchema = z
  .object({
    code: FindingCode,
    severity: FindingSeverity,
    date: z.string().optional(),
    rawModel: z.string().optional(),
    refSessionHash: z.string().optional(),
    projectHash: z.string().optional(),
    refModel: RefModel.optional(),
    inputTokens: z.number().int().nonnegative().optional(),
    outputTokens: z.number().int().nonnegative().optional(),
    totalTokens: z.number().int().nonnegative().optional(),
    value: z.number().nonnegative().optional(),
    threshold: z.number().nonnegative().optional(),
  })
  .strict();
export type Finding = z.infer<typeof FindingSchema>;
