import assert from "node:assert/strict";
import { normalizeCcusageJson, normalizeModel } from "./normalize.js";
import { PLACEHOLDER_SALT, requireHashSalt, saltedSha256, UNKNOWN_HASH } from "./utils.js";

assert.equal(normalizeModel(undefined), "UNKNOWN");
assert.equal(normalizeModel(null), "UNKNOWN");
assert.equal(normalizeModel(""), "UNKNOWN");
assert.equal(normalizeModel("   "), "UNKNOWN");
assert.equal(normalizeModel("gpt-5.5"), "GPT_5_5");
assert.equal(normalizeModel("gpt-5.4-mini"), "GPT_5_4_MINI");
assert.equal(normalizeModel("gpt-5.4-mini-experimental"), "GPT_5_4_MINI");
assert.equal(normalizeModel("gpt-5.4"), "GPT_5_4");
assert.equal(normalizeModel("gpt-5-codex"), "GPT_5_CODEX");
assert.equal(normalizeModel("codex-auto-preview"), "CODEX_AUTO_PREVIEW");
assert.equal(normalizeModel("unclassified-model"), "OTHER");
assert.equal(
  normalizeModel("custom-codex-enterprise", {
    modelPrefixMap: [{ prefix: "custom-codex", refModel: "GPT_5_CODEX" }],
  }),
  "GPT_5_CODEX",
);
assert.equal(
  normalizeModel("gpt-5.4-mini-with-custom-prefix", {
    modelPrefixMap: [{ prefix: "gpt-5.4", refModel: "OTHER" }],
  }),
  "GPT_5_4_MINI",
);

assert.equal(requireHashSalt({ CODEX_USAGE_REVIEW_HASH_SALT: "local-test-salt" }), "local-test-salt");
assert.throws(() => requireHashSalt({}), /CODEX_USAGE_REVIEW_HASH_SALT/);
assert.throws(() => requireHashSalt({ CODEX_USAGE_REVIEW_HASH_SALT: "" }), /CODEX_USAGE_REVIEW_HASH_SALT/);
assert.throws(() => requireHashSalt({ CODEX_USAGE_REVIEW_HASH_SALT: "   " }), /CODEX_USAGE_REVIEW_HASH_SALT/);
assert.throws(
  () => requireHashSalt({ CODEX_USAGE_REVIEW_HASH_SALT: PLACEHOLDER_SALT }),
  /CODEX_USAGE_REVIEW_HASH_SALT/,
);

const rawSessionId = "raw-session-id-for-hash-test";
const rawProjectPath = "C:\\Users\\Example\\private-project";
const hashA = saltedSha256(rawSessionId, "salt-a");
const hashAAgain = saltedSha256(rawSessionId, "salt-a");
const hashB = saltedSha256(rawSessionId, "salt-b");

assert.equal(hashA, hashAAgain);
assert.notEqual(hashA, hashB);
assert.equal(hashA.length, 16);
assert.ok(!hashA.includes(rawSessionId));
assert.equal(saltedSha256("", "salt-a"), UNKNOWN_HASH);
assert.equal(saltedSha256("   ", "salt-a"), UNKNOWN_HASH);
assert.equal(saltedSha256(null, "salt-a"), UNKNOWN_HASH);

const normalized = normalizeCcusageJson(
  {
    sessions: [
      {
        lastActivity: "2026-06-21T00:00:00Z",
        models: {
          "gpt-5.4-mini-raw-variant": {
            inputTokens: 10,
            outputTokens: 2,
            totalTokens: 12,
          },
          "custom-raw-model": {
            inputTokens: 3,
            outputTokens: 4,
            totalTokens: 7,
          },
        },
        sessionId: rawSessionId,
        directory: rawProjectPath,
      },
    ],
  },
  "normalize-test-salt",
  { modelPrefixMap: [{ prefix: "custom-raw", refModel: "CODEX_AUTO_PREVIEW" }] },
);

assert.equal(normalized.length, 2);
assert.deepEqual(
  normalized.map((item) => item.refModel),
  ["GPT_5_4_MINI", "CODEX_AUTO_PREVIEW"],
);
assert.deepEqual(
  normalized.map((item) => item.rawModel),
  ["gpt-5.4-mini-raw-variant", "custom-raw-model"],
);

for (const item of normalized) {
  assert.equal(item.date, "2026-06-21T00:00:00Z");
  assert.notEqual(item.sessionHash, rawSessionId);
  assert.notEqual(item.projectHash, rawProjectPath);
  assert.ok(!Object.values(item).includes(rawSessionId));
  assert.ok(!Object.values(item).includes(rawProjectPath));
}

console.log("normalize/hash unit tests passed");
