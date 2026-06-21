# Security Policy

## Overview

`codex-usage-review` processes local Codex usage metadata through `ccusage` and generates local Markdown/CSV reports.

The tool is designed to keep raw logs and raw ccusage JSON on the local machine.

## Sensitive Data

The following data may be sensitive:

- Codex session logs
- ccusage raw JSON
- prompts
- assistant responses
- source code snippets
- local file paths
- project names
- customer names
- system names
- error messages
- session IDs
- API keys
- access tokens
- environment variables

## Rules

- Do not upload logs.
- Do not upload generated reports automatically.
- Do not send data to external services.
- Do not add telemetry or analytics.
- Do not add auto-update behavior.
- Do not edit Codex logs.
- Do not edit ccusage data.
- Do not commit files under `reports/`.
- Do not commit `.env`.
- Do not include prompt body in generated Markdown/CSV reports.
- Do not include assistant body in generated Markdown/CSV reports.
- Do not include source code snippets in generated Markdown/CSV reports.
- Do not include full local file paths in generated Markdown/CSV reports.
- Do not include raw session IDs in generated Markdown/CSV reports.
- Do not include raw project paths in generated Markdown/CSV reports.
- Do not output cost values.

## Hashing

Session IDs and project paths are converted to salted SHA-256 pseudonyms before report output.

Hashing is pseudonymization and obfuscation, not secrecy. A salted hash may still be guessed if the original value space is small or the salt is known.

Set `CODEX_USAGE_REVIEW_HASH_SALT` in `.env`. The tool fails if the salt is missing, empty, whitespace-only, or the placeholder value.

## Model Fields

Raw model strings may be printed only as `rawModel` model-name fields in normalized usage, findings, Markdown, and CSV reports.

Model values are also normalized into `RefModel` as `refModel`.

Allowed `RefModel` values:

- `GPT_5_5`
- `GPT_5_4`
- `GPT_5_4_MINI`
- `GPT_5_CODEX`
- `CODEX_AUTO_PREVIEW`
- `OTHER`
- `UNKNOWN`

`UNKNOWN` means the model value is missing or unavailable.

`OTHER` means the model value is present but not classified into a known enum.

## Findings

Findings use fixed structured fields and fixed message templates.

Findings are detected from session rows only. Daily aggregate rows do not include session or project identifiers and are not mixed into high-token session ranking or findings.

Findings must not contain arbitrary free-form strings derived from raw ccusage data.

## Raw JSON

Raw JSON files are local-only artifacts:

```text
reports/ccusage-daily.raw.json
reports/ccusage-session.raw.json
```

These files may contain sensitive metadata. Do not commit them, and review them carefully before sharing.

## Generated Reports

Generated Markdown and CSV reports are safer than raw JSON, but still may contain usage metadata.

Before sharing generated reports, confirm:

- no raw prompt text is included
- no raw assistant text is included
- no source snippets are included
- no full local paths are included
- no raw session IDs are included
- no raw project paths are included
- no cost values are included
- session/project identifiers are salted hashes
