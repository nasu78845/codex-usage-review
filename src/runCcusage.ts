import { execa } from "execa";
import { classifyCcusageCommandFailure, SafeReviewError } from "./reviewErrors.js";

export const CCUSAGE_PACKAGE_SPEC = "ccusage@20.0.14";

export function resolveNpxCommand(platform = process.platform): "npx" | "npx.cmd" {
  return platform === "win32" ? "npx.cmd" : "npx";
}

export async function runCcusage(command: "daily" | "session"): Promise<unknown> {
  let stdout: string;
  try {
    const result = await execa(resolveNpxCommand(), ["--yes", CCUSAGE_PACKAGE_SPEC, "codex", command, "--json"], {
      reject: true,
    });
    stdout = result.stdout;
  } catch (error: unknown) {
    throw new SafeReviewError(classifyCcusageCommandFailure(error));
  }

  try {
    return JSON.parse(stdout);
  } catch {
    throw new SafeReviewError("CCUSAGE_INVALID_JSON");
  }
}
