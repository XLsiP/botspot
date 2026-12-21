---
name: shared-summary-parity
description: Where Summary.luau and web/src/summary.ts tend to diverge despite passing shared cases; check these on any summary/report change
metadata:
  type: project
---

Since ship 011 (report v5), Summary.luau and web/src/summary.ts must print identical shared lines, checked
only by tests/shared/summary-cases.json. The fixtures miss edge cases; diff both on a scratch report.

Known divergence spots (found 2026-12-21 reviewing ship 011):
- JS plain-object lookups keyed by game text (`reached[name] !== undefined`, `targets[x] ??=`) hit
  Object.prototype: a target named `constructor`/`toString` is silently dropped from "Never reached".
  Fix: Object.hasOwn / Object.create(null).
- Lua `%s` is ASCII whitespace; JS `\s` also matches NBSP, U+2028 etc., so clip() flattens differently.
- `%.0f` prints `-0`; the JS whole() prints `0`.

**Why:** "can't drift" is the ship's main promise, and a dropped target is a finding that never gets reported.
**How to apply:** run both summaries on the same scratch JSON (lune script + `node file.ts` in /tmp) and diff.
