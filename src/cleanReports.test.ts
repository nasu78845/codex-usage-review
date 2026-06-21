import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { CLEAN_REPORT_FILENAMES, cleanReports, dryRunCleanReports, validateCleanReportsArgs } from "./cleanReports.js";

assert.doesNotThrow(() => validateCleanReportsArgs([]));
assert.doesNotThrow(() => validateCleanReportsArgs(["--help"]));
assert.doesNotThrow(() => validateCleanReportsArgs(["-h"]));
assert.doesNotThrow(() => validateCleanReportsArgs(["--dry-run"]));
assert.throws(() => validateCleanReportsArgs(["--oops"]), /only supports --help, -h, and --dry-run/);
assert.throws(() => validateCleanReportsArgs(["--help", "--oops"]), /only supports --help, -h, and --dry-run/);
assert.throws(() => validateCleanReportsArgs(["--dry-run", "--oops"]), /only supports --help, -h, and --dry-run/);
assert.throws(() => validateCleanReportsArgs(["--dry-run", "--help"]), /only supports --help, -h, and --dry-run/);
assert.throws(() => validateCleanReportsArgs(["reports"]), /only supports --help, -h, and --dry-run/);

const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "codex-clean-reports-test-"));
const reportsDir = path.join(tmpDir, "reports");
await fs.mkdir(reportsDir, { recursive: true });

for (const filename of CLEAN_REPORT_FILENAMES) {
  await fs.writeFile(path.join(reportsDir, filename), "generated test file", "utf8");
}

const keepFile = path.join(reportsDir, "ccusage-daily.sample.json");
await fs.writeFile(keepFile, "sample should stay", "utf8");

const outsideFile = path.join(tmpDir, "outside.txt");
await fs.writeFile(outsideFile, "outside should stay", "utf8");

const dryRunResult = await dryRunCleanReports(tmpDir);
assert.deepEqual(dryRunResult.present, [...CLEAN_REPORT_FILENAMES]);
assert.deepEqual(dryRunResult.missing, []);

for (const filename of CLEAN_REPORT_FILENAMES) {
  assert.equal(await fs.readFile(path.join(reportsDir, filename), "utf8"), "generated test file");
}

const result = await cleanReports(tmpDir);
assert.deepEqual(result.deleted, [...CLEAN_REPORT_FILENAMES]);
assert.deepEqual(result.missing, []);

for (const filename of CLEAN_REPORT_FILENAMES) {
  await assert.rejects(() => fs.stat(path.join(reportsDir, filename)), /ENOENT/);
}

assert.equal(await fs.readFile(keepFile, "utf8"), "sample should stay");
assert.equal(await fs.readFile(outsideFile, "utf8"), "outside should stay");

const secondResult = await cleanReports(tmpDir);
assert.deepEqual(secondResult.deleted, []);
assert.deepEqual(secondResult.missing, [...CLEAN_REPORT_FILENAMES]);

const dryRunAfterClean = await dryRunCleanReports(tmpDir);
assert.deepEqual(dryRunAfterClean.present, []);
assert.deepEqual(dryRunAfterClean.missing, [...CLEAN_REPORT_FILENAMES]);

await fs.rm(tmpDir, { recursive: true, force: true });

console.log("clean reports unit tests passed");
