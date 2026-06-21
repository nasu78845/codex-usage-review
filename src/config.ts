import { z } from "zod";
import { RefModel } from "./schemas.js";

export const DEFAULT_REVIEW_CONFIG = {
  highTotalTokensThreshold: 200_000,
  heavyTokenRatioThreshold: 0.85,
  modelPrefixMap: [] as Array<{ prefix: string; refModel: z.infer<typeof RefModel> }>,
} as const;

export const ModelPrefixMappingSchema = z
  .object({
    prefix: z.string().trim().min(1),
    refModel: RefModel,
  })
  .strict();

export const ReviewConfigSchema = z
  .object({
    highTotalTokensThreshold: z.number().int().positive(),
    heavyTokenRatioThreshold: z.number().positive().max(1),
    modelPrefixMap: z.array(ModelPrefixMappingSchema),
  })
  .strict();

export type ReviewConfig = z.infer<typeof ReviewConfigSchema>;

export function loadReviewConfig(env = process.env): ReviewConfig {
  const result = ReviewConfigSchema.safeParse({
    highTotalTokensThreshold: readOptionalNumber(
      env.CODEX_USAGE_REVIEW_HIGH_TOTAL_TOKENS_THRESHOLD,
      DEFAULT_REVIEW_CONFIG.highTotalTokensThreshold,
    ),
    heavyTokenRatioThreshold: readOptionalNumber(
      env.CODEX_USAGE_REVIEW_HEAVY_TOKEN_RATIO_THRESHOLD,
      DEFAULT_REVIEW_CONFIG.heavyTokenRatioThreshold,
    ),
    modelPrefixMap: readModelPrefixMap(env.CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON),
  });
  if (!result.success) {
    throw new Error(
      "CODEX_USAGE_REVIEW detection thresholds must be valid positive numbers. Ratio threshold must be greater than 0 and at most 1.",
    );
  }
  return result.data;
}

function readModelPrefixMap(value: string | undefined): ReviewConfig["modelPrefixMap"] {
  if (value === undefined || value.trim().length === 0) {
    return [...DEFAULT_REVIEW_CONFIG.modelPrefixMap];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON must be valid JSON.");
  }

  const result = z.array(ModelPrefixMappingSchema).safeParse(parsed);
  if (!result.success) {
    throw new Error("CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON must be an array of prefix/refModel mappings.");
  }

  return result.data.map((mapping) => ({
    prefix: mapping.prefix.trim().toLowerCase(),
    refModel: mapping.refModel,
  }));
}

function readOptionalNumber(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim().length === 0) {
    return fallback;
  }
  return Number(value);
}
