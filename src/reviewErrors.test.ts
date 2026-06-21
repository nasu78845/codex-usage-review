import assert from "node:assert/strict";
import { classifyCcusageCommandFailure, SafeReviewError, safeReviewFailureMessage } from "./reviewErrors.js";

const dangerous = {
  message: "Command failed: C:\\Users\\fixture-user\\secret-project raw-session-id-should-not-leak",
  shortMessage: "gpt-5.4-mini-secret-raw-model SECRET_PROMPT_TEXT_SHOULD_NOT_LEAK",
  stderr: "npm error FetchError: request to https://registry.npmjs.org/ccusage failed sk-should-not-leak",
  stdout: "SECRET_ASSISTANT_TEXT_SHOULD_NOT_LEAK CUSTOMER_NAME_SHOULD_NOT_LEAK",
};

assert.equal(classifyCcusageCommandFailure(dangerous), "CCUSAGE_NPM_FETCH_FAILED");
assert.equal(classifyCcusageCommandFailure({ message: "ccusage exited 1" }), "CCUSAGE_COMMAND_FAILED");

const safeMessages = [
  safeReviewFailureMessage(new SafeReviewError("CCUSAGE_NPM_FETCH_FAILED")),
  safeReviewFailureMessage(new SafeReviewError("CCUSAGE_COMMAND_FAILED")),
  safeReviewFailureMessage(new SafeReviewError("CCUSAGE_INVALID_JSON")),
  safeReviewFailureMessage(new Error("Invalid CLI option: --secret-path=C:\\Users\\fixture-user\\secret-project")),
  safeReviewFailureMessage(new Error("unexpected raw-session-id-should-not-leak")),
];

assert.match(safeMessages[0] ?? "", /Network or npm fetch may have failed/);
assert.match(safeMessages[1] ?? "", /ccusage command failed/);
assert.match(safeMessages[2] ?? "", /not valid JSON/);
assert.match(safeMessages[3] ?? "", /ccusage was not run and raw JSON was not written/);
assert.match(safeMessages[4] ?? "", /report generation failed/);

const rendered = safeMessages.join("\n");
for (const value of [
  "SECRET_PROMPT_TEXT_SHOULD_NOT_LEAK",
  "SECRET_ASSISTANT_TEXT_SHOULD_NOT_LEAK",
  "C:\\Users\\fixture-user\\secret-project",
  "raw-session-id-should-not-leak",
  "gpt-5.4-mini-secret-raw-model",
  "sk-should-not-leak",
  "CUSTOMER_NAME_SHOULD_NOT_LEAK",
]) {
  assert.ok(!rendered.includes(value), `dangerous string leaked from safe error: ${value}`);
}

console.log("review error unit tests passed");
