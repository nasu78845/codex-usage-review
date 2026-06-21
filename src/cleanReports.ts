import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hasHelpFlag } from "./cli.js";

export const REPORTS_DIR = "reports";

export const CLEAN_REPORT_FILENAMES = [
  "ccusage-daily.raw.json",
  "ccusage-session.raw.json",
  "codex-usage-review.md",
  "codex-usage-review.csv",
] as const;

export type CleanReportsResult = {
  deleted: string[];
  missing: string[];
};

export type CleanReportsDryRunResult = {
  present: string[];
  missing: string[];
};

export function renderCleanReportsHelp(): string {
  return [
    "codex-usage-review clean:reports",
    "",
    "Usage:",
    "  npm.cmd run clean:reports -- [options]",
    "",
    "Options:",
    "  --help, -h    Show this help without deleting files.",
    "  --dry-run     Show which generated report files would be deleted without deleting files.",
    "",
    "Deletes only these fixed generated report files under reports/:",
    ...CLEAN_REPORT_FILENAMES.map((filename) => `  - ${REPORTS_DIR}/${filename}`),
    "",
    "Sample files, arbitrary paths, and directories are not deleted.",
  ].join("\n");
}

export function validateCleanReportsArgs(args: string[]): void {
  if (
    args.length === 0 ||
    (args.length === 1 && (args[0] === "--help" || args[0] === "-h" || args[0] === "--dry-run"))
  ) {
    return;
  }
  throw new Error("Invalid CLI option: clean:reports only supports --help, -h, and --dry-run.");
}

export async function dryRunCleanReports(baseDir = process.cwd()): Promise<CleanReportsDryRunResult> {
  const reportsDir = path.resolve(baseDir, REPORTS_DIR);
  const present: string[] = [];
  const missing: string[] = [];

  for (const filename of CLEAN_REPORT_FILENAMES) {
    const target = path.join(reportsDir, filename);
    assertAllowedTarget(reportsDir, target);
    try {
      await fs.access(target);
      present.push(filename);
    } catch (error: unknown) {
      if (isNotFoundError(error)) {
        missing.push(filename);
        continue;
      }
      throw error;
    }
  }

  return { present, missing };
}

export async function cleanReports(baseDir = process.cwd()): Promise<CleanReportsResult> {
  const reportsDir = path.resolve(baseDir, REPORTS_DIR);
  const deleted: string[] = [];
  const missing: string[] = [];

  for (const filename of CLEAN_REPORT_FILENAMES) {
    const target = path.join(reportsDir, filename);
    assertAllowedTarget(reportsDir, target);
    try {
      await fs.unlink(target);
      deleted.push(filename);
    } catch (error: unknown) {
      if (isNotFoundError(error)) {
        missing.push(filename);
        continue;
      }
      throw error;
    }
  }

  return { deleted, missing };
}

function assertAllowedTarget(reportsDir: string, target: string): void {
  const relative = path.relative(reportsDir, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("Refusing to clean files outside reports directory.");
  }
}

function isNotFoundError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

function isMainModule(): boolean {
  return process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isMainModule()) {
  const args = process.argv.slice(2);
  const argsError = getCleanReportsArgsError(args);
  if (argsError) {
    console.error(`${argsError} No files were deleted.`);
    process.exitCode = 1;
  } else {
    if (hasHelpFlag(args)) {
      console.log(renderCleanReportsHelp());
      process.exitCode = 0;
    } else if (args.includes("--dry-run")) {
      dryRunCleanReports()
        .then((result) => {
          console.log("Dry run only. No files were deleted.");
          for (const filename of result.present) {
            console.log(`Would delete: ${REPORTS_DIR}/${filename}`);
          }
          for (const filename of result.missing) {
            console.log(`Already absent: ${REPORTS_DIR}/${filename}`);
          }
        })
        .catch(() => {
          console.error("Failed to inspect generated report files. No files were deleted.");
          process.exitCode = 1;
        });
    } else {
      cleanReports()
        .then((result) => {
          console.log(`Deleted ${result.deleted.length} generated report file(s).`);
          if (result.missing.length > 0) {
            console.log(`Already absent: ${result.missing.length} generated report file(s).`);
          }
        })
        .catch(() => {
          console.error("Failed to clean generated report files.");
          process.exitCode = 1;
        });
    }
  }
}

function getCleanReportsArgsError(args: string[]): string | null {
  try {
    validateCleanReportsArgs(args);
    return null;
  } catch (error: unknown) {
    return error instanceof Error ? error.message : "Invalid CLI option.";
  }
}
