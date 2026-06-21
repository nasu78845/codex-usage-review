import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { detectWaste } from "./detectWaste.js";
import { normalizeCcusageJson, normalizeModel } from "./normalize.js";
import { renderUsageCsv } from "./reportCsv.js";
import { renderMarkdownReport } from "./reportMarkdown.js";
import { ALLOWED_FINDING_KEYS, ALLOWED_USAGE_ITEM_KEYS } from "./schemas.js";

const fixturePath = new URL("../fixtures/safety-ccusage.json", import.meta.url);
const raw = JSON.parse(await fs.readFile(fixturePath, "utf8")) as unknown;
const items = normalizeCcusageJson(raw, "fixture-test-salt");
const findings = detectWaste(items);
const markdown = renderMarkdownReport(items, findings);
const csv = renderUsageCsv(items, findings);
const rendered = `${markdown}\n${csv}`;

assert.equal(normalizeModel("gpt-5.4-mini"), "GPT_5_4_MINI");
assert.equal(normalizeModel("gpt-5.4"), "GPT_5_4");

assert.ok(items.length > 0, "fixture should normalize into usage items");
for (const item of items) {
  assert.deepEqual(Object.keys(item), [...ALLOWED_USAGE_ITEM_KEYS]);
}

for (const finding of findings) {
  const keys = Object.keys(finding);
  for (const key of keys) {
    assert.ok((ALLOWED_FINDING_KEYS as readonly string[]).includes(key), `unexpected finding key: ${key}`);
  }
}

const dangerousStrings = [
  "PROMPT_BODY_SHOULD_NOT_LEAK",
  "ASSISTANT_BODY_SHOULD_NOT_LEAK",
  "SECRET_PROMPT_TEXT_SHOULD_NOT_LEAK",
  "SECRET_ASSISTANT_TEXT_SHOULD_NOT_LEAK",
  "secretSourceCodeShouldNotLeak",
  "SOURCE_CODE_SNIPPET_SHOULD_NOT_LEAK",
  "C:\\Users\\Example\\secret-project\\repo",
  "D:\\Work\\customer-name\\another-repo",
  "E:\\Private\\path",
  "raw-session-id-should-not-leak",
  "another-raw-session-id",
  "blank-model-session",
  "sk-should-not-leak",
  "CUSTOMER_NAME_SHOULD_NOT_LEAK",
  "costUsd",
  "123.45",
];

for (const value of dangerousStrings) {
  assert.ok(!rendered.includes(value), `dangerous string leaked: ${value}`);
}

assert.ok(rendered.includes("GPT_5_4_MINI"));
assert.ok(rendered.includes("gpt-5.4-mini-secret-raw-model"));
assert.ok(rendered.includes("unclassified-secret-model-string"));
const findingsSection = markdown.split("## Findings")[1] ?? "";
assert.ok(findingsSection.includes("gpt-5.4-mini-secret-raw-model"));
assert.ok(rendered.includes("OTHER"));
assert.ok(rendered.includes("UNKNOWN"));
assert.ok(!findings.some((finding) => String(finding.code) === "UNEXPECTED_MODEL"));
assert.ok(rendered.includes("## Review Thresholds"));
assert.ok(rendered.includes("HIGH_TOTAL_TOKENS: totalTokens >= 200000"));
assert.ok(rendered.includes("INPUT_HEAVY / OUTPUT_HEAVY: token ratio >= 0.8500"));
assert.ok(rendered.includes("## How To Read This Report"));
assert.ok(rendered.includes("## Session Token Summary"));
assert.ok(rendered.includes("### Session Tokens By RawModel"));
assert.ok(rendered.includes("## Daily Token Summary"));
assert.ok(rendered.includes("## Session Usage"));
assert.ok(rendered.includes("## Daily Usage"));
assert.ok(rendered.includes("## High-Token Session Top 10"));
assert.ok(rendered.startsWith("# Codex Usage Review"));
assert.ok(csv.startsWith('"recordType","source","rank","date","rawModel","refModel"'));

const csvRows = csv
  .trimEnd()
  .split("\n")
  .slice(1)
  .map((line) => line.split(",").map((cell) => cell.slice(1, -1).replace(/""/g, '"')));
const usageRows = csvRows.filter((row) => row[0] === "usage");
for (let index = 1; index < usageRows.length; index += 1) {
  const previous = usageRows[index - 1]!;
  const current = usageRows[index]!;
  assert.ok(
    previous[3]! > current[3]! || (previous[3] === current[3] && Number(previous[8]) >= Number(current[8])),
    "usage rows should be sorted by date desc, then totalTokens desc",
  );
}

assert.ok(usageRows.every((row) => row[1] === "session"), "fixture usage rows should be session sourced");

const findingRows = csvRows.filter((row) => row[0] === "finding" && row[11] !== "NO_FINDINGS");
assert.ok(findingRows.length > 0, "fixture should produce context-rich findings");
for (const row of findingRows) {
  assert.equal(row[1], "session", "finding row should be session sourced");
  assert.ok(row[3], "finding row should include date");
  assert.ok(row[4], "finding row should include rawModel");
  assert.ok(row[5], "finding row should include refModel");
  assert.ok(row[6], "finding row should include inputTokens");
  assert.ok(row[7], "finding row should include outputTokens");
  assert.ok(row[8], "finding row should include totalTokens");
  assert.ok(row[9], "finding row should include sessionHash");
  assert.ok(row[10], "finding row should include projectHash");
}

const customThresholdReport = renderMarkdownReport(items, findings, items, {
  highTotalTokensThreshold: 12345,
  heavyTokenRatioThreshold: 0.75,
});
assert.ok(customThresholdReport.includes("HIGH_TOTAL_TOKENS: totalTokens >= 12345"));
assert.ok(customThresholdReport.includes("INPUT_HEAVY / OUTPUT_HEAVY: token ratio >= 0.7500"));

console.log("report safety tests passed");
