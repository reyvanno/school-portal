
# School Portal — Prompt Library

Kumpulan instruksi reusable untuk pekerjaan Codex CLI.

## Available Prompts

| File | Purpose |
|---|---|
| 01-audit.md | Audit kode dan integrasi tanpa mengubah file |
| 02-implementation.md | Implementasi fitur dengan scope terbatas |
| 03-debugging.md | Analisis dan perbaikan bug |
| 04-testing.md | Build dan pengujian fitur |

## How to Use

Jalankan Codex dari root project School Portal.

Contoh:

Audit:
"Read prompts/01-audit.md and audit the Schedule module."

Implementation:
"Read prompts/02-implementation.md and implement the requested task."

Debugging:
"Read prompts/03-debugging.md and investigate the reported issue."

Testing:
"Read prompts/04-testing.md and test the Schedule module."

## Important Rules

- Always work from the project root.
- Follow AGENTS.md.
- Keep each task limited to one feature or objective.
- Preserve all existing local changes.
- Do not assume backend functionality without API evidence.
- Provide concise reports.
