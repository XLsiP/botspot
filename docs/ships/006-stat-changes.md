# Ship 006: What happened to leaderstats

Status: in-progress

## Goal
The summary says whether bots' leaderstats (Coins, Level, ...) moved during the run, so a broken
or too-slow economy in the first minutes shows up.

## Why
A new player who earns nothing in the first minutes quits. The report already has `statsStart`
and `statsEnd` per bot, but the summary never reads them.

## Done means
- For each stat name seen in any bot's `statsStart` or `statsEnd`, Summary prints one line:
  - `Stat Coins: changed for 3 of 4 bots: 2 up (+5 to +15), 1 down (-2)` when some bots' value changed (range over
    the bots that changed, signed; one number when they all changed by the same amount), or
  - `Stat Coins: no bot's value changed`.
- A bot counts toward a stat only if it has a number for it in both `statsStart` and `statsEnd`.
  Bots missing either side are left out of the "of N" count, and the line ends
  `(K bots had no reading)` so nothing is hidden.
- Stat lines don't count as problems: `No problems found` still prints when stats are the only lines.
- Stats sorted by name. Unit tests pass (19 total). StyLua, Selene, luau-lsp pass.

## Playtest checks
1. Run bots on the practice game -> `Stat Coins: changed for N of 4 bots (...)` with N of at least 1
   (bots pick up coins).

## Files in scope
- plugin/src/Summary.luau, tests/Summary.spec.luau

## Out of scope
- Bot behavior, the report format, judging whether a gain is "too slow" (needs real runs first).

## Reviews required
- reviewer (always)
- silent-failure-hunter: no

## Open questions
- None.
