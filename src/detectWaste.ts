import { FindingSchema } from "./schemas.js";
import { DEFAULT_REVIEW_CONFIG } from "./config.js";
import type { ReviewConfig } from "./config.js";
import type { Finding, UsageItem } from "./schemas.js";

export function detectWaste(items: UsageItem[], config: ReviewConfig = DEFAULT_REVIEW_CONFIG): Finding[] {
  const findings: Finding[] = [];

  for (const item of items) {
    const context = usageContext(item);

    if (item.totalTokens >= config.highTotalTokensThreshold) {
      findings.push(
        FindingSchema.parse({
          code: "HIGH_TOTAL_TOKENS",
          severity: "HIGH",
          ...context,
          value: item.totalTokens,
          threshold: config.highTotalTokensThreshold,
        }),
      );
    }

    if (item.totalTokens > 0 && item.inputTokens / item.totalTokens >= config.heavyTokenRatioThreshold) {
      findings.push(
        FindingSchema.parse({
          code: "INPUT_HEAVY",
          severity: "WARN",
          ...context,
          value: item.inputTokens / item.totalTokens,
          threshold: config.heavyTokenRatioThreshold,
        }),
      );
    }

    if (item.totalTokens > 0 && item.outputTokens / item.totalTokens >= config.heavyTokenRatioThreshold) {
      findings.push(
        FindingSchema.parse({
          code: "OUTPUT_HEAVY",
          severity: "WARN",
          ...context,
          value: item.outputTokens / item.totalTokens,
          threshold: config.heavyTokenRatioThreshold,
        }),
      );
    }

    if (item.refModel === "UNKNOWN") {
      findings.push(
        FindingSchema.parse({
          code: "UNKNOWN_MODEL",
          severity: "WARN",
          ...context,
        }),
      );
    }
  }

  if (findings.length === 0) {
    findings.push(FindingSchema.parse({ code: "NO_FINDINGS", severity: "INFO" }));
  }

  return findings;
}

function usageContext(item: UsageItem): Pick<
  Finding,
  | "date"
  | "rawModel"
  | "refSessionHash"
  | "projectHash"
  | "refModel"
  | "inputTokens"
  | "outputTokens"
  | "totalTokens"
> {
  return {
    date: item.date,
    rawModel: item.rawModel,
    refSessionHash: item.sessionHash,
    projectHash: item.projectHash,
    refModel: item.refModel,
    inputTokens: item.inputTokens,
    outputTokens: item.outputTokens,
    totalTokens: item.totalTokens,
  };
}
