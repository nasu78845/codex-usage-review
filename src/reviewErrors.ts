export type ReviewFailureKind =
  | "CONFIGURATION_ERROR"
  | "INVALID_CLI_OPTION"
  | "CCUSAGE_NPM_FETCH_FAILED"
  | "CCUSAGE_COMMAND_FAILED"
  | "CCUSAGE_INVALID_JSON"
  | "REPORT_GENERATION_FAILED";

const SAFE_REVIEW_FAILURE_MESSAGES: Record<ReviewFailureKind, string> = {
  CONFIGURATION_ERROR: "configuration failed. Check CODEX_USAGE_REVIEW_* settings.",
  INVALID_CLI_OPTION: "invalid CLI option. ccusage was not run and raw JSON was not written.",
  CCUSAGE_NPM_FETCH_FAILED: "ccusage command failed. Network or npm fetch may have failed. Raw data was not printed.",
  CCUSAGE_COMMAND_FAILED: "ccusage command failed. Raw data was not printed.",
  CCUSAGE_INVALID_JSON: "ccusage output was not valid JSON. Raw data was not printed.",
  REPORT_GENERATION_FAILED: "report generation failed. Raw data was not printed.",
};

export class SafeReviewError extends Error {
  readonly kind: ReviewFailureKind;

  constructor(kind: ReviewFailureKind) {
    super(kind);
    this.name = "SafeReviewError";
    this.kind = kind;
  }
}

export function safeReviewFailureMessage(error: unknown): string {
  if (error instanceof SafeReviewError) {
    return SAFE_REVIEW_FAILURE_MESSAGES[error.kind];
  }

  const message = error instanceof Error ? error.message : "";
  if (message.includes("CODEX_USAGE_REVIEW_HASH_SALT")) {
    return "CODEX_USAGE_REVIEW_HASH_SALT must be set to a non-placeholder local random value.";
  }
  if (message.includes("CODEX_USAGE_REVIEW detection thresholds")) {
    return "CODEX_USAGE_REVIEW detection thresholds must be valid positive numbers. Ratio threshold must be greater than 0 and at most 1.";
  }
  if (message.includes("CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON")) {
    return "CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON must be valid JSON array of prefix/refModel mappings.";
  }
  if (message.includes("Invalid CLI option")) {
    return SAFE_REVIEW_FAILURE_MESSAGES.INVALID_CLI_OPTION;
  }

  return SAFE_REVIEW_FAILURE_MESSAGES.REPORT_GENERATION_FAILED;
}

export function classifyCcusageCommandFailure(error: unknown): ReviewFailureKind {
  const text = collectErrorText(error).toLowerCase();
  if (
    text.includes("registry.npmjs.org") ||
    text.includes("fetcherror") ||
    text.includes("eacces") ||
    text.includes("enotfound") ||
    text.includes("eai_again") ||
    text.includes("econnreset") ||
    text.includes("etimedout")
  ) {
    return "CCUSAGE_NPM_FETCH_FAILED";
  }
  return "CCUSAGE_COMMAND_FAILED";
}

function collectErrorText(error: unknown): string {
  if (error === null || typeof error !== "object") {
    return "";
  }

  const parts: string[] = [];
  for (const key of ["message", "shortMessage", "stderr", "stdout"]) {
    const value = (error as Record<string, unknown>)[key];
    if (typeof value === "string") {
      parts.push(value);
    }
  }
  return parts.join("\n");
}
