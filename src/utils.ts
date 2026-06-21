import crypto from "node:crypto";
import fs from "node:fs/promises";
import dotenv from "dotenv";

dotenv.config();

export const PLACEHOLDER_SALT = "replace-with-your-local-random-salt";
export const UNKNOWN_HASH = "UNKNOWN";

export function requireHashSalt(env = process.env): string {
  const salt = env.CODEX_USAGE_REVIEW_HASH_SALT;
  if (!salt || salt.trim().length === 0 || salt.trim() === PLACEHOLDER_SALT) {
    throw new Error(
      "CODEX_USAGE_REVIEW_HASH_SALT must be set to a non-placeholder local random value.",
    );
  }
  return salt;
}

export function saltedSha256(value: unknown, salt: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    return UNKNOWN_HASH;
  }
  return crypto
    .createHash("sha256")
    .update(salt)
    .update(":")
    .update(value)
    .digest("hex")
    .slice(0, 16);
}

export function ensureDirectory(path: string): Promise<void> {
  return fs.mkdir(path, { recursive: true }).then(() => undefined);
}
