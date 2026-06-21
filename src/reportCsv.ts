import type { Finding, UsageItem } from "./schemas.js";

export function renderUsageCsv(items: UsageItem[], findings: Finding[]): string {
  const lines = [
    [
      "recordType",
      "source",
      "rank",
      "date",
      "rawModel",
      "refModel",
      "inputTokens",
      "outputTokens",
      "totalTokens",
      "sessionHash",
      "projectHash",
      "findingCode",
      "severity",
      "value",
      "threshold",
    ],
  ];

  for (const source of ["session", "daily", "unknown"] as const) {
    const sourceItems = sortUsageForReport(items.filter((item) => item.source === source));
    for (const [index, item] of sourceItems.entries()) {
      lines.push([
        "usage",
        item.source,
        String(index + 1),
        item.date,
        item.rawModel,
        item.refModel,
        String(item.inputTokens),
        String(item.outputTokens),
        String(item.totalTokens),
        item.sessionHash,
        item.projectHash,
        "",
        "",
        "",
        "",
      ]);
    }
  }

  for (const finding of sortFindingsForReport(findings)) {
    lines.push([
      "finding",
      "session",
      "",
      finding.date ?? "",
      finding.rawModel ?? "",
      finding.refModel ?? "",
      typeof finding.inputTokens === "number" ? String(finding.inputTokens) : "",
      typeof finding.outputTokens === "number" ? String(finding.outputTokens) : "",
      typeof finding.totalTokens === "number" ? String(finding.totalTokens) : "",
      finding.refSessionHash ?? "",
      finding.projectHash ?? "",
      finding.code,
      finding.severity,
      typeof finding.value === "number" ? String(finding.value) : "",
      typeof finding.threshold === "number" ? String(finding.threshold) : "",
    ]);
  }

  return `${lines.map((row) => row.map(csvCell).join(",")).join("\n")}\n`;
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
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
