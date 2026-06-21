# codex-usage-review

`codex-usage-review` is a local wrapper around `ccusage` for generating safer Codex usage review reports.

It runs ccusage Codex daily/session summaries, normalizes the output, and writes Markdown/CSV reports that avoid prompt text, assistant text, source snippets, full local paths, raw session IDs, raw project paths, and cost values.

## Features

- Runs `npx ccusage@20.0.14 codex daily --json`
- Runs `npx ccusage@20.0.14 codex session --json`
- Saves raw ccusage JSON locally under `reports/`
- Generates `reports/codex-usage-review.md`
- Generates `reports/codex-usage-review.csv`
- Separates daily aggregate rows from session rows
- Shows high-token session top 10 from session rows only
- Detects high-token, input-heavy, output-heavy, and unknown-model patterns
- Uses salted SHA-256 pseudonyms for session and project identifiers
- Keeps report output on a whitelisted normalized schema

## Non-Goals

This tool does not:

- calculate official billing
- calculate official Azure OpenAI cost
- calculate official APIM quota
- upload logs
- edit Codex logs
- send reports externally
- output cost values

## Setup

Install dependencies:

```powershell
npm.cmd install
```

Copy `.env.example` to `.env` and set a local random salt:

```powershell
Copy-Item .env.example .env
notepad .env
```

Required:

```text
CODEX_USAGE_REVIEW_HASH_SALT=<local-random-value>
```

Do not use the placeholder value from `.env.example`.

Optional thresholds and model prefix mappings:

```text
CODEX_USAGE_REVIEW_HIGH_TOTAL_TOKENS_THRESHOLD=200000
CODEX_USAGE_REVIEW_HEAVY_TOKEN_RATIO_THRESHOLD=0.85
CODEX_USAGE_REVIEW_MODEL_PREFIX_MAP_JSON=[{"prefix":"custom-codex","refModel":"GPT_5_CODEX"}]
```

## Commands

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run review
```

Useful variants:

```powershell
npm.cmd run review -- --help
npm.cmd run review -- --out-dir reports
npm.cmd run review -- --no-raw
npm.cmd run review -- --format markdown
npm.cmd run review -- --format markdown,csv
npm.cmd run clean:reports -- --help
npm.cmd run clean:reports -- --dry-run
npm.cmd run clean:reports
```

## Reports

Default `npm.cmd run review` writes:

- `reports/ccusage-daily.raw.json`
- `reports/ccusage-session.raw.json`
- `reports/codex-usage-review.md`
- `reports/codex-usage-review.csv`

The `reports/` directory is ignored by Git. Raw JSON may contain sensitive local metadata and should stay local.

Markdown and CSV reports are safer than raw JSON, but still contain usage metadata. Review generated reports before sharing them.

## Report Model

Reports are generated from normalized `UsageItem` and `Finding` objects.

`UsageItem` fields:

- `source`
- `date`
- `rawModel`
- `refModel`
- `inputTokens`
- `outputTokens`
- `totalTokens`
- `sessionHash`
- `projectHash`

`Finding` fields:

- `code`
- `severity`
- `date`
- `rawModel`
- `refSessionHash`
- `projectHash`
- `refModel`
- `inputTokens`
- `outputTokens`
- `totalTokens`
- `value`
- `threshold`

Daily aggregate rows and session rows are reported separately because daily rows do not include session or project identifiers. Findings are detected from session rows only.

## Safety Notes

- Raw prompt text is not included in generated Markdown/CSV.
- Raw assistant text is not included in generated Markdown/CSV.
- Source code snippets are not included in generated Markdown/CSV.
- Full local paths are not included in generated Markdown/CSV.
- Raw session IDs and raw project paths are not included in generated Markdown/CSV.
- Session and project identifiers are salted hashes.
- Hashing is pseudonymization and obfuscation, not secrecy.
- Raw model strings are included only as `rawModel` model-name fields.
- `refModel` is a coarse normalized enum.
- Cost values are not output.

## License

MIT
