---
name: verify
description: Run AI Playtester's full verification loop (unit tests, format, lint, types, banned APIs, secret scan, diff review) and print a PASS/FAIL table. Use after finishing a change, before every commit that ends a stage, and before opening a PR.
---

# Verify

Evidence, not claims: run every phase, even if an earlier one fails, then report.
Argument (optional): `quick` skips the diff review. $ARGUMENTS

## Phases
Run from the repo root. Keep the last ~20 lines of output for each.

1. **Unit tests**: `lune run tests/run`
2. **Format**: `stylua --check plugin testgame tests`
3. **Lint**: `selene plugin testgame`
4. **Types**: `rojo sourcemap plugin.project.json -o sourcemap.json` then
   `luau-lsp analyze --sourcemap=sourcemap.json --definitions=<roblox defs> plugin/src`
   (definitions file path in CLAUDE.md's Development Commands).
5. **Banned APIs**: `grep -rnE 'VirtualInputManager|fireproximityprompt|firesignal|getconnections|hookfunction|loadstring|(^|[^.:A-Za-z_])(wait|spawn|delay)\(' plugin testgame`
   Any hit fails.
6. **Secrets**: `git diff main...HEAD -U0 | grep -nEi '^\+.*(sk-ant-[A-Za-z0-9-]{20}|AKIA[0-9A-Z]{16}|BEGIN [A-Z ]*PRIVATE KEY|(api_?key|secret|token|password)\w*\s*[:=]\s*["'"'"'][^"'"'"' ]{12,})'`
   Any hit fails. Never print a real secret; name the file and line only.
7. **Diff review** (skip on `quick`): `git diff main...HEAD --stat`. Check every changed file is
   in the active spec's "Files in scope"; flag `print(` without `[AI Playtester]`, TODOs without a
   ship number, edits to tests/ made by the implementer, and inserted instance names that don't
   start with `__Playtester`.

## Report
```
Verify: PASS | FAIL
| Phase     | Result | Detail                        |
| unit      | PASS   | 12 passed                     |
| format    | PASS   |                               |
| lint      | PASS   |                               |
| types     | PASS   |                               |
| banned    | PASS   |                               |
| secrets   | PASS   |                               |
| diff      | WARN   | docs/x.md not in spec scope   |
Playtest checks: NOT RUN (needs Alex in Studio)
```
FAIL if any of unit, format, lint, types, banned or secrets fails. On FAIL, list the first error
of each failing phase and stop; do not open a PR on a FAIL.
