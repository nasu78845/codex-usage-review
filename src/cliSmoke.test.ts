import assert from "node:assert/strict";
import { execa } from "execa";

const reviewHelp = await execa("tsx", ["src/index.ts", "--help"]);
assert.equal(reviewHelp.exitCode, 0);
assert.match(reviewHelp.stdout, /codex-usage-review/);
assert.match(reviewHelp.stdout, /without running ccusage or writing reports/);
assert.match(reviewHelp.stdout, /HIGH_TOTAL_TOKENS: 200000/);
assert.match(reviewHelp.stdout, /HEAVY_TOKEN_RATIO: 0.85/);
assert.match(reviewHelp.stdout, /CODEX_USAGE_REVIEW_HIGH_TOTAL_TOKENS_THRESHOLD/);
assert.match(reviewHelp.stdout, /CODEX_USAGE_REVIEW_HEAVY_TOKEN_RATIO_THRESHOLD/);
assert.equal(reviewHelp.stderr, "");

const reviewInvalid = await execa("tsx", ["src/index.ts", "--help", "--oops"], { reject: false });
assert.equal(reviewInvalid.exitCode, 1);
assert.match(reviewInvalid.stderr, /ccusage was not run and raw JSON was not written/);
assert.doesNotMatch(reviewInvalid.stderr, /ccusage or report generation failed/);

const cleanHelp = await execa("tsx", ["src/cleanReports.ts", "--help"]);
assert.equal(cleanHelp.exitCode, 0);
assert.match(cleanHelp.stdout, /codex-usage-review clean:reports/);
assert.match(cleanHelp.stdout, /without deleting files/);
assert.match(cleanHelp.stdout, /--dry-run/);
assert.equal(cleanHelp.stderr, "");

const cleanDryRun = await execa("tsx", ["src/cleanReports.ts", "--dry-run"]);
assert.equal(cleanDryRun.exitCode, 0);
assert.match(cleanDryRun.stdout, /Dry run only\. No files were deleted\./);

const cleanInvalid = await execa("tsx", ["src/cleanReports.ts", "--oops"], { reject: false });
assert.equal(cleanInvalid.exitCode, 1);
assert.match(cleanInvalid.stderr, /No files were deleted/);

const cleanMixedDryRun = await execa("tsx", ["src/cleanReports.ts", "--dry-run", "--oops"], { reject: false });
assert.equal(cleanMixedDryRun.exitCode, 1);
assert.match(cleanMixedDryRun.stderr, /No files were deleted/);

console.log("cli smoke tests passed");
