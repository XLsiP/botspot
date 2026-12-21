---
name: summary-no-problems-patterns
description: Recurring ways Summary.luau / web/src/summary.ts print "No problems found." for runs that went wrong (zero bots, legacy encodeError, hidden errors, caps)
metadata:
  type: project
---

Places where the "No problems found." decision has gone wrong before (found in ship 011 review, 2026-12-21):

- Zero bots (no client joined, `bots` missing/not a list) -> both summaries print "0 bots ... No problems found." Nothing treats an empty `bots` as a problem.
- Legacy v3/v4 encode-failure reports are `{ version, encodeError }` with no `aborted`; Summary never reads `encodeError`, so they summarize as clean. The upload button re-summarizes saved reports, so legacy shapes matter.
- `endReason == "aborted"` alone (no `aborted` string) is not flagged; only `type(report.aborted) == "string"` is.
- Lines added with `add` instead of `addProblem` (e.g. the Roblox "Hidden: N errors" line) do not block "No problems found." Main's older line-count rule did block it. fromRobloxScript also matches developers' forked PlayerModule.
- Caps drop data silently: BotServer MAX_ERRORS 100 server / 100 per bot client, MAX_EVENTS_PER_BOT 500; web runner errors 2000 total, in-page hook queue 5000. The report records no dropped count and the summary prints "(x100)" as if exact.
- Web targets only come from `goal` hooks; `reached` for an undeclared target is not counted in any summary line.

**Why:** these are the exact routes to a clean-looking report for a broken game.
**How to apply:** on any Summary/BotServer/runner diff, quickly test these shapes with a scratch Lune script (require needs a relative path like ../../home/user/...).
