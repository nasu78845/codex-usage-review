import path from "node:path";
import { z } from "zod";
import { DEFAULT_REVIEW_CONFIG } from "./config.js";

const OutputFormatSchema = z.enum(["markdown", "csv"]);
export type OutputFormat = z.infer<typeof OutputFormatSchema>;

export const CliOptionsSchema = z
  .object({
    outDir: z.string().min(1),
    writeRaw: z.boolean(),
    allowRawOutsideReports: z.boolean(),
    formats: z.array(OutputFormatSchema).min(1),
  })
  .strict();

export type CliOptions = z.infer<typeof CliOptionsSchema>;

export const DEFAULT_CLI_OPTIONS: CliOptions = {
  outDir: path.resolve("reports"),
  writeRaw: true,
  allowRawOutsideReports: false,
  formats: ["markdown", "csv"],
};

export function hasHelpFlag(args: string[]): boolean {
  return args.some((arg) => arg === "--help" || arg === "-h");
}

export function validateReviewHelpArgs(args: string[]): void {
  if (!hasHelpFlag(args) || args.every((arg) => arg === "--help" || arg === "-h")) {
    return;
  }
  throw new Error("Invalid CLI option: review help only supports --help and -h.");
}

export function renderReviewHelp(): string {
  return [
    "codex-usage-review",
    "",
    "Usage:",
    "  npm.cmd run review -- [options]",
    "",
    "Options:",
    "  --help, -h                     Show this help without running ccusage or writing reports.",
    "  --no-raw                       Do not write raw ccusage JSON files.",
    "  --out-dir <dir>                Write generated outputs to a directory. Defaults to reports/.",
    "  --format <markdown,csv>        Write markdown, csv, or markdown,csv. Defaults to both.",
    "  --allow-raw-outside-reports    Allow raw JSON writes outside reports/. Requires explicit review approval.",
    "",
    "Default thresholds:",
    `  HIGH_TOTAL_TOKENS: ${DEFAULT_REVIEW_CONFIG.highTotalTokensThreshold}`,
    `  HEAVY_TOKEN_RATIO: ${DEFAULT_REVIEW_CONFIG.heavyTokenRatioThreshold}`,
    "",
    "Threshold environment variables:",
    "  CODEX_USAGE_REVIEW_HIGH_TOTAL_TOKENS_THRESHOLD",
    "  CODEX_USAGE_REVIEW_HEAVY_TOKEN_RATIO_THRESHOLD",
    "",
    "Safety:",
    "  Reports are rendered from whitelisted normalized UsageItem/Finding objects.",
    "  Raw prompt text, assistant text, source snippets, full paths, raw IDs, and cost values are excluded from MVP reports. Raw model strings are included as model names.",
  ].join("\n");
}

export function parseCliArgs(args: string[]): CliOptions {
  const options: CliOptions = { ...DEFAULT_CLI_OPTIONS, formats: [...DEFAULT_CLI_OPTIONS.formats] };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--help" || arg === "-h") {
      throw new Error("Invalid CLI option: help must be handled before parsing run options.");
    }

    if (arg === "--no-raw") {
      options.writeRaw = false;
      continue;
    }

    if (arg === "--allow-raw-outside-reports") {
      options.allowRawOutsideReports = true;
      continue;
    }

    if (arg === "--out-dir") {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) {
        throw new Error("Invalid CLI option: --out-dir requires a directory value.");
      }
      options.outDir = path.resolve(value);
      index += 1;
      continue;
    }

    if (arg?.startsWith("--out-dir=")) {
      const value = arg.slice("--out-dir=".length);
      if (value.trim().length === 0) {
        throw new Error("Invalid CLI option: --out-dir requires a directory value.");
      }
      options.outDir = path.resolve(value);
      continue;
    }

    if (arg === "--format") {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) {
        throw new Error("Invalid CLI option: --format requires markdown,csv or one format.");
      }
      options.formats = parseFormatList(value);
      index += 1;
      continue;
    }

    if (arg?.startsWith("--format=")) {
      options.formats = parseFormatList(arg.slice("--format=".length));
      continue;
    }

    throw new Error("Invalid CLI option. Supported options are --out-dir, --no-raw, --allow-raw-outside-reports, and --format.");
  }

  const parsed = CliOptionsSchema.parse(options);
  if (parsed.writeRaw && !parsed.allowRawOutsideReports && path.resolve(parsed.outDir) !== path.resolve("reports")) {
    throw new Error("Invalid CLI option: writing raw JSON outside reports/ requires --allow-raw-outside-reports or --no-raw.");
  }
  return parsed;
}

function parseFormatList(value: string): OutputFormat[] {
  const formats = value
    .split(",")
    .map((format) => format.trim())
    .filter((format) => format.length > 0);
  const unique = [...new Set(formats)];
  const result = z.array(OutputFormatSchema).min(1).safeParse(unique);
  if (!result.success) {
    throw new Error("Invalid CLI option: --format must be markdown, csv, or markdown,csv.");
  }
  return result.data;
}
