import assert from "node:assert/strict";
import { DEFAULT_REVIEW_CONFIG, loadReviewConfig } from "./config.js";
import { detectWaste } from "./detectWaste.js";
import type { UsageItem } from "./schemas.js";

assert.deepEqual(loadReviewConfig({}), DEFAULT_REVIEW_CONFIG);
assert.deepEqual(
  loadReviewConfig({
    CODEX_USAGE_REVIEW_HIGH_TOTAL_TOKENS_THRESHOLD: "12345",
    CODEX_USAGE_REVIEW_HEAVY_TOKEN_RATIO_THRESHOLD: "0.75",
    CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON: '[{"prefix":"custom-codex","refModel":"GPT_5_CODEX"}]',
  }),
  {
    highTotalTokensThreshold: 12345,
    heavyTokenRatioThreshold: 0.75,
    modelPrefixMap: [{ prefix: "custom-codex", refModel: "GPT_5_CODEX" }],
  },
);
assert.deepEqual(
  loadReviewConfig({
    CODEX_USAGE_REVIEW_HIGH_TOTAL_TOKENS_THRESHOLD: "",
    CODEX_USAGE_REVIEW_HEAVY_TOKEN_RATIO_THRESHOLD: "   ",
  }),
  DEFAULT_REVIEW_CONFIG,
);
assert.throws(
  () => loadReviewConfig({ CODEX_USAGE_REVIEW_HIGH_TOTAL_TOKENS_THRESHOLD: "0" }),
  /CODEX_USAGE_REVIEW detection thresholds/,
);
assert.throws(
  () => loadReviewConfig({ CODEX_USAGE_REVIEW_HIGH_TOTAL_TOKENS_THRESHOLD: "10.5" }),
  /CODEX_USAGE_REVIEW detection thresholds/,
);
assert.throws(
  () => loadReviewConfig({ CODEX_USAGE_REVIEW_HEAVY_TOKEN_RATIO_THRESHOLD: "1.5" }),
  /CODEX_USAGE_REVIEW detection thresholds/,
);
assert.throws(
  () => loadReviewConfig({ CODEX_USAGE_REVIEW_HEAVY_TOKEN_RATIO_THRESHOLD: "not-a-number" }),
  /CODEX_USAGE_REVIEW detection thresholds/,
);
assert.throws(
  () => loadReviewConfig({ CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON: "not-json" }),
  /CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON/,
);
assert.throws(
  () => loadReviewConfig({ CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON: '[{"prefix":"x","refModel":"RAW"}]' }),
  /CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON/,
);

const baseItem: UsageItem = {
  source: "session",
  date: "2026-06-21",
  rawModel: "gpt-5.5",
  refModel: "GPT_5_5",
  inputTokens: 60,
  outputTokens: 40,
  totalTokens: 100,
  sessionHash: "session-hash",
  projectHash: "project-hash",
};

const defaultFindings = detectWaste([baseItem]);
assert.deepEqual(
  defaultFindings.map((finding) => finding.code),
  ["NO_FINDINGS"],
);

const tunedFindings = detectWaste([baseItem], {
  highTotalTokensThreshold: 100,
  heavyTokenRatioThreshold: 0.6,
  modelPrefixMap: [],
});
assert.deepEqual(
  tunedFindings.map((finding) => finding.code),
  ["HIGH_TOTAL_TOKENS", "INPUT_HEAVY"],
);
assert.equal(tunedFindings[0]?.threshold, 100);
assert.equal(tunedFindings[1]?.threshold, 0.6);

console.log("config/detect unit tests passed");
