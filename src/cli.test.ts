import assert from "node:assert/strict";
import path from "node:path";
import { renderCleanReportsHelp } from "./cleanReports.js";
import { DEFAULT_CLI_OPTIONS, hasHelpFlag, parseCliArgs, renderReviewHelp, validateReviewHelpArgs } from "./cli.js";

assert.deepEqual(parseCliArgs([]), DEFAULT_CLI_OPTIONS);
assert.equal(hasHelpFlag(["--help"]), true);
assert.equal(hasHelpFlag(["-h"]), true);
assert.equal(hasHelpFlag(["--no-raw"]), false);
assert.doesNotThrow(() => validateReviewHelpArgs([]));
assert.doesNotThrow(() => validateReviewHelpArgs(["--help"]));
assert.doesNotThrow(() => validateReviewHelpArgs(["-h"]));
assert.doesNotThrow(() => validateReviewHelpArgs(["--help", "-h"]));
assert.doesNotThrow(() => validateReviewHelpArgs(["--no-raw"]));
assert.throws(() => validateReviewHelpArgs(["--help", "--oops"]), /review help only supports --help and -h/);
assert.throws(() => validateReviewHelpArgs(["--help", "--no-raw"]), /review help only supports --help and -h/);
assert.match(renderReviewHelp(), /without running ccusage or writing reports/);
assert.match(renderReviewHelp(), /--allow-raw-outside-reports/);
assert.match(renderReviewHelp(), /HIGH_TOTAL_TOKENS: 200000/);
assert.match(renderReviewHelp(), /HEAVY_TOKEN_RATIO: 0.85/);
assert.match(renderReviewHelp(), /CODEX_USAGE_REVIEW_HIGH_TOTAL_TOKENS_THRESHOLD/);
assert.match(renderReviewHelp(), /CODEX_USAGE_REVIEW_HEAVY_TOKEN_RATIO_THRESHOLD/);
assert.match(renderCleanReportsHelp(), /without deleting files/);
assert.match(renderCleanReportsHelp(), /reports\/codex-usage-review\.md/);

assert.deepEqual(parseCliArgs(["--no-raw"]), {
  ...DEFAULT_CLI_OPTIONS,
  writeRaw: false,
});

assert.deepEqual(parseCliArgs(["--format", "markdown"]), {
  ...DEFAULT_CLI_OPTIONS,
  formats: ["markdown"],
});

assert.deepEqual(parseCliArgs(["--format=csv,markdown,csv"]), {
  ...DEFAULT_CLI_OPTIONS,
  formats: ["csv", "markdown"],
});

assert.throws(() => parseCliArgs(["--out-dir", "tmp-review-output"]), /requires --allow-raw-outside-reports or --no-raw/);

assert.deepEqual(parseCliArgs(["--out-dir=tmp-review-output", "--no-raw", "--format=csv"]), {
  outDir: path.resolve("tmp-review-output"),
  writeRaw: false,
  allowRawOutsideReports: false,
  formats: ["csv"],
});

assert.deepEqual(parseCliArgs(["--out-dir=tmp-review-output", "--allow-raw-outside-reports"]), {
  ...DEFAULT_CLI_OPTIONS,
  outDir: path.resolve("tmp-review-output"),
  allowRawOutsideReports: true,
});

assert.throws(() => parseCliArgs(["--out-dir"]), /Invalid CLI option/);
assert.throws(() => parseCliArgs(["--format"]), /Invalid CLI option/);
assert.throws(() => parseCliArgs(["--format=xml"]), /Invalid CLI option/);
assert.throws(() => parseCliArgs(["--unknown"]), /Invalid CLI option/);
assert.throws(() => parseCliArgs(["--help"]), /help must be handled/);

console.log("cli unit tests passed");
