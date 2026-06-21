import fs from "node:fs/promises";
import path from "node:path";
import { hasHelpFlag, parseCliArgs, renderReviewHelp, validateReviewHelpArgs } from "./cli.js";
import { loadReviewConfig } from "./config.js";
import { detectWaste } from "./detectWaste.js";
import { normalizeCcusageJson } from "./normalize.js";
import { renderUsageCsv } from "./reportCsv.js";
import { renderMarkdownReport } from "./reportMarkdown.js";
import { safeReviewFailureMessage } from "./reviewErrors.js";
import { runCcusage } from "./runCcusage.js";
import { ensureDirectory, requireHashSalt } from "./utils.js";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  validateReviewHelpArgs(args);
  if (hasHelpFlag(args)) {
    console.log(renderReviewHelp());
    return;
  }

  const cliOptions = parseCliArgs(args);
  const salt = requireHashSalt();
  const config = loadReviewConfig();
  await ensureDirectory(cliOptions.outDir);

  const [dailyRaw, sessionRaw] = await Promise.all([runCcusage("daily"), runCcusage("session")]);

  if (cliOptions.writeRaw) {
    await fs.writeFile(path.join(cliOptions.outDir, "ccusage-daily.raw.json"), `${JSON.stringify(dailyRaw, null, 2)}\n`, "utf8");
    await fs.writeFile(
      path.join(cliOptions.outDir, "ccusage-session.raw.json"),
      `${JSON.stringify(sessionRaw, null, 2)}\n`,
      "utf8",
    );
  }

  const dailyItems = normalizeCcusageJson(dailyRaw, salt, config, "daily");
  const sessionItems = normalizeCcusageJson(sessionRaw, salt, config, "session");
  const items = [...dailyItems, ...sessionItems];
  const findings = detectWaste(sessionItems, config);

  if (cliOptions.formats.includes("markdown")) {
    await fs.writeFile(
      path.join(cliOptions.outDir, "codex-usage-review.md"),
      renderMarkdownReport(items, findings, sessionItems, config),
      "utf8",
    );
  }
  if (cliOptions.formats.includes("csv")) {
    await fs.writeFile(path.join(cliOptions.outDir, "codex-usage-review.csv"), renderUsageCsv(items, findings), "utf8");
  }

  console.log("Generated safe local reports.");
}

main().catch((error: unknown) => {
  console.error(`Review failed: ${safeReviewFailureMessage(error)}`);
  process.exitCode = 1;
});
