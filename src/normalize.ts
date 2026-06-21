import { UsageItemSchema } from "./schemas.js";
import { DEFAULT_REVIEW_CONFIG } from "./config.js";
import type { ReviewConfig } from "./config.js";
import type { RefModel, UsageItem, UsageSource } from "./schemas.js";
import { saltedSha256 } from "./utils.js";

type RawRecord = Record<string, unknown>;

export function normalizeModel(value: unknown, config: Pick<ReviewConfig, "modelPrefixMap"> = DEFAULT_REVIEW_CONFIG): RefModel {
  if (typeof value !== "string" || value.trim().length === 0) {
    return "UNKNOWN";
  }

  const model = value.trim().toLowerCase();
  if (model.includes("gpt-5.5")) return "GPT_5_5";
  if (model.includes("gpt-5.4-mini")) return "GPT_5_4_MINI";
  if (model.includes("gpt-5.4")) return "GPT_5_4";
  if (model.includes("gpt-5-codex")) return "GPT_5_CODEX";
  if (model.includes("codex-auto-preview")) return "CODEX_AUTO_PREVIEW";
  for (const mapping of config.modelPrefixMap) {
    if (model.startsWith(mapping.prefix)) {
      return mapping.refModel;
    }
  }
  return "OTHER";
}

export function normalizeRawModel(value: unknown): string {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : "UNKNOWN";
}

export function normalizeCcusageJson(
  raw: unknown,
  salt: string,
  config: Pick<ReviewConfig, "modelPrefixMap"> = DEFAULT_REVIEW_CONFIG,
  source: UsageSource = inferUsageSource(raw),
): UsageItem[] {
  return collectRecords(raw)
    .flatMap(expandModelRecords)
    .map((record) => normalizeRecord(record, salt, config, source))
    .filter((item): item is UsageItem => item !== null);
}

function normalizeRecord(
  record: RawRecord,
  salt: string,
  config: Pick<ReviewConfig, "modelPrefixMap">,
  source: UsageSource,
): UsageItem | null {
  const inputTokens = readNumber(record, [
    "inputTokens",
    "input_tokens",
    "input",
    "promptTokens",
    "prompt_tokens",
  ]);
  const outputTokens = readNumber(record, [
    "outputTokens",
    "output_tokens",
    "output",
    "completionTokens",
    "completion_tokens",
  ]);
  const totalTokens =
    readNumber(record, ["totalTokens", "total_tokens", "total"]) ??
    (inputTokens ?? 0) + (outputTokens ?? 0);

  if (inputTokens === null && outputTokens === null && totalTokens === null) {
    return null;
  }

  const candidate = {
    source,
    date: readString(record, ["date", "day", "lastActivity", "createdAt", "created_at", "timestamp"]) ?? "UNKNOWN",
    rawModel: normalizeRawModel(readFirst(record, ["model", "modelName", "model_name"])),
    refModel: normalizeModel(readFirst(record, ["model", "modelName", "model_name"]), config),
    inputTokens: inputTokens ?? 0,
    outputTokens: outputTokens ?? 0,
    totalTokens: totalTokens ?? 0,
    sessionHash: saltedSha256(
      readFirst(record, ["sessionId", "session_id", "session", "conversationId", "conversation_id"]),
      salt,
    ),
    projectHash: saltedSha256(
      readFirst(record, ["projectPath", "project_path", "cwd", "directory", "project"]),
      salt,
    ),
  };

  return UsageItemSchema.parse(candidate);
}

function inferUsageSource(raw: unknown): UsageSource {
  if (!isRecord(raw)) {
    return "unknown";
  }
  if (Array.isArray(raw.sessions)) {
    return "session";
  }
  if (Array.isArray(raw.daily) || Array.isArray(raw.days)) {
    return "daily";
  }
  return "unknown";
}

function collectRecords(value: unknown): RawRecord[] {
  if (Array.isArray(value)) {
    return value.filter(isRecord);
  }
  if (!isRecord(value)) {
    return [];
  }

  for (const key of ["sessions", "daily", "days", "data", "items", "rows", "records"]) {
    const child = value[key];
    if (Array.isArray(child)) {
      return child.filter(isRecord);
    }
  }

  return [value];
}

function isRecord(value: unknown): value is RawRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function expandModelRecords(record: RawRecord): RawRecord[] {
  const models = record.models;
  if (!isRecord(models)) {
    return [record];
  }

  const expanded = Object.entries(models)
    .filter((entry): entry is [string, RawRecord] => typeof entry[0] === "string" && isRecord(entry[1]))
    .map(([model, stats]) => {
      const { models: _models, ...base } = record;
      return { ...base, ...stats, model };
    });

  return expanded.length > 0 ? expanded : [record];
}

function readFirst(record: RawRecord, keys: string[]): unknown {
  for (const key of keys) {
    if (key in record) return record[key];
  }
  return undefined;
}

function readString(record: RawRecord, keys: string[]): string | null {
  const value = readFirst(record, keys);
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(record: RawRecord, keys: string[]): number | null {
  const value = readFirst(record, keys);
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.trunc(value);
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return Math.trunc(parsed);
    }
  }
  return null;
}
