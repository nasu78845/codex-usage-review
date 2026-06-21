import { DEFAULT_REVIEW_CONFIG } from "./config.js";
import type { ReviewConfig } from "./config.js";
import type { Finding, FindingCode, UsageItem } from "./schemas.js";

const findingTemplates: Record<FindingCode, string> = {
  HIGH_TOTAL_TOKENS: "Session total tokens exceeded the MVP high-token threshold.",
  INPUT_HEAVY: "Input tokens dominate this session; context size may be worth reviewing.",
  OUTPUT_HEAVY: "Output tokens dominate this session; generated output volume may be worth reviewing.",
  UNKNOWN_MODEL: "Model was missing or unavailable after normalization.",
  NO_FINDINGS: "No MVP findings were detected.",
};

export function renderMarkdownReport(
  items: UsageItem[],
  findings: Finding[],
  highTokenItems: UsageItem[] = items,
  config: Pick<ReviewConfig, "highTotalTokensThreshold" | "heavyTokenRatioThreshold"> = DEFAULT_REVIEW_CONFIG,
): string {
  const dailyItems = items.filter((item) => item.source === "daily");
  const sessionItems = items.filter((item) => item.source === "session");
  const unknownItems = items.filter((item) => item.source === "unknown");
  const dailySummary = summarizeUsage(dailyItems);
  const sessionSummary = summarizeUsage(sessionItems);
  const topItems = highTokenItems
    .filter((item) => item.source === "session")
    .sort((a, b) => b.totalTokens - a.totalTokens)
    .slice(0, 10);
  const sortedSessionItems = sortUsageForReport(sessionItems);
  const sortedDailyItems = sortUsageForReport(dailyItems);
  const sortedUnknownItems = sortUsageForReport(unknownItems);
  const sortedFindings = sortFindingsForReport(findings);
  const lines: string[] = [
    "# Codex Usage Review",
    "",
    "This report is a local helper for technical leads reviewing Codex usage tendencies and improvement points.",
    "",
    "It is not an official billing source, APIM quota source, Azure OpenAI cost source, or proof of actual charges.",
    "",
    "Session and project identifiers are salted SHA-256 pseudonyms. Hashing is pseudonymization and obfuscation, not secrecy.",
    "",
    "MVP reports exclude prompt text, assistant text, source code snippets, full local paths, raw session IDs, raw project paths, and cost values. Raw model strings are included as model names.",
    "",
    "## How To Read This Report",
    "",
    "- `rawModel` is the model or deployment name from normalized ccusage data.",
    "- `refModel` is the coarse normalized model classification used for grouping and checks.",
    "- Session and daily ccusage rows are reported separately because daily rows do not include session or project identifiers.",
    "- Session usage, daily usage, and finding rows are sorted by newest date first, then by largest totalTokens.",
    "- Findings are detected from session rows only and include source usage context without exposing prompts or paths.",
    "",
    "## Review Thresholds",
    "",
    `- HIGH_TOTAL_TOKENS: totalTokens >= ${config.highTotalTokensThreshold}`,
    `- INPUT_HEAVY / OUTPUT_HEAVY: token ratio >= ${formatNumber(config.heavyTokenRatioThreshold)}`,
    "",
    "## Session Token Summary",
    "",
    `- Session rows: ${sessionSummary.rows}`,
    `- Total input tokens: ${sessionSummary.inputTokens}`,
    `- Total output tokens: ${sessionSummary.outputTokens}`,
    `- Total tokens: ${sessionSummary.totalTokens}`,
    "",
    "### Session Tokens By RawModel",
    "",
    "| rawModel | refModel | rows | inputTokens | outputTokens | totalTokens |",
    "| --- | --- | ---: | ---: | ---: | ---: |",
    ...sessionSummary.byModel.map(
      (item) =>
        `| ${escapeMd(item.rawModel)} | ${item.refModel} | ${item.rows} | ${item.inputTokens} | ${item.outputTokens} | ${item.totalTokens} |`,
    ),
    "",
    "## Daily Token Summary",
    "",
    `- Daily rows: ${dailySummary.rows}`,
    `- Total input tokens: ${dailySummary.inputTokens}`,
    `- Total output tokens: ${dailySummary.outputTokens}`,
    `- Total tokens: ${dailySummary.totalTokens}`,
    "",
    "### Daily Tokens By RawModel",
    "",
    "| rawModel | refModel | rows | inputTokens | outputTokens | totalTokens |",
    "| --- | --- | ---: | ---: | ---: | ---: |",
    ...dailySummary.byModel.map(
      (item) =>
        `| ${escapeMd(item.rawModel)} | ${item.refModel} | ${item.rows} | ${item.inputTokens} | ${item.outputTokens} | ${item.totalTokens} |`,
    ),
    "",
    "## High-Token Session Top 10",
    "",
    "| rank | date | rawModel | refModel | totalTokens | inputTokens | outputTokens | sessionHash | projectHash |",
    "| ---: | --- | --- | --- | ---: | ---: | ---: | --- | --- |",
    ...topItems.map(
      (item, index) =>
        `| ${index + 1} | ${escapeMd(item.date)} | ${escapeMd(item.rawModel)} | ${item.refModel} | ${item.totalTokens} | ${item.inputTokens} | ${item.outputTokens} | ${item.sessionHash} | ${item.projectHash} |`,
    ),
    "",
    "## Session Usage",
    "",
    "| date | rawModel | refModel | inputTokens | outputTokens | totalTokens | sessionHash | projectHash |",
    "| --- | --- | --- | ---: | ---: | ---: | --- | --- |",
  ];

  for (const item of sortedSessionItems) {
    lines.push(
      `| ${escapeMd(item.date)} | ${escapeMd(item.rawModel)} | ${item.refModel} | ${item.inputTokens} | ${item.outputTokens} | ${item.totalTokens} | ${item.sessionHash} | ${item.projectHash} |`,
    );
  }

  lines.push(
    "",
    "## Daily Usage",
    "",
    "| date | rawModel | refModel | inputTokens | outputTokens | totalTokens |",
    "| --- | --- | --- | ---: | ---: | ---: |",
  );

  for (const item of sortedDailyItems) {
    lines.push(
      `| ${escapeMd(item.date)} | ${escapeMd(item.rawModel)} | ${item.refModel} | ${item.inputTokens} | ${item.outputTokens} | ${item.totalTokens} |`,
    );
  }

  if (sortedUnknownItems.length > 0) {
    lines.push(
      "",
      "## Unknown Source Usage",
      "",
      "| date | rawModel | refModel | inputTokens | outputTokens | totalTokens | sessionHash | projectHash |",
      "| --- | --- | --- | ---: | ---: | ---: | --- | --- |",
    );

    for (const item of sortedUnknownItems) {
      lines.push(
        `| ${escapeMd(item.date)} | ${escapeMd(item.rawModel)} | ${item.refModel} | ${item.inputTokens} | ${item.outputTokens} | ${item.totalTokens} | ${item.sessionHash} | ${item.projectHash} |`,
      );
    }
  }

  lines.push("", "## Findings", "");

  for (const finding of sortedFindings) {
    const details = [
      `code=${finding.code}`,
      `severity=${finding.severity}`,
      finding.date ? `date=${escapeInline(finding.date)}` : null,
      finding.rawModel ? `rawModel=${escapeInline(finding.rawModel)}` : null,
      finding.refModel ? `refModel=${finding.refModel}` : null,
      typeof finding.inputTokens === "number" ? `inputTokens=${finding.inputTokens}` : null,
      typeof finding.outputTokens === "number" ? `outputTokens=${finding.outputTokens}` : null,
      typeof finding.totalTokens === "number" ? `totalTokens=${finding.totalTokens}` : null,
      finding.refSessionHash ? `sessionHash=${finding.refSessionHash}` : null,
      finding.projectHash ? `projectHash=${finding.projectHash}` : null,
      typeof finding.value === "number" ? `value=${formatNumber(finding.value)}` : null,
      typeof finding.threshold === "number" ? `threshold=${formatNumber(finding.threshold)}` : null,
    ].filter(Boolean);
    lines.push(`- ${findingTemplates[finding.code]} (${details.join(", ")})`);
  }

  lines.push("");
  return lines.join("\n");
}

function escapeMd(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

function escapeInline(value: string): string {
  return escapeMd(value).replace(/\)/g, "\\)");
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(4);
}

function summarizeUsage(items: UsageItem[]): {
  rows: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  byModel: Array<{
    rawModel: string;
    refModel: string;
    rows: number;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  }>;
} {
  const totals = {
    rows: items.length,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
  };
  const byModel = new Map<
    string,
    { rawModel: string; refModel: string; rows: number; inputTokens: number; outputTokens: number; totalTokens: number }
  >();

  for (const item of items) {
    totals.inputTokens += item.inputTokens;
    totals.outputTokens += item.outputTokens;
    totals.totalTokens += item.totalTokens;

    const modelKey = `${item.rawModel}\u0000${item.refModel}`;
    const model = byModel.get(modelKey) ?? {
      rawModel: item.rawModel,
      refModel: item.refModel,
      rows: 0,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    };
    model.rows += 1;
    model.inputTokens += item.inputTokens;
    model.outputTokens += item.outputTokens;
    model.totalTokens += item.totalTokens;
    byModel.set(modelKey, model);
  }

  return {
    ...totals,
    byModel: [...byModel.values()].sort(
      (a, b) => b.totalTokens - a.totalTokens || a.rawModel.localeCompare(b.rawModel) || a.refModel.localeCompare(b.refModel),
    ),
  };
}

function sortUsageForReport(items: UsageItem[]): UsageItem[] {
  return [...items].sort(compareUsageItems);
}

function compareUsageItems(a: UsageItem, b: UsageItem): number {
  return (
    b.date.localeCompare(a.date) ||
    b.totalTokens - a.totalTokens ||
    a.rawModel.localeCompare(b.rawModel) ||
    a.sessionHash.localeCompare(b.sessionHash)
  );
}

function sortFindingsForReport(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => {
    return (
      (b.date ?? "").localeCompare(a.date ?? "") ||
      (b.totalTokens ?? 0) - (a.totalTokens ?? 0) ||
      a.code.localeCompare(b.code) ||
      (a.refSessionHash ?? "").localeCompare(b.refSessionHash ?? "")
    );
  });
}
