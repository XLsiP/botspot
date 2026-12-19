# Ship 005: Where bots gave up

Status: in-progress

## Goal
The summary says where bots quit, not only that they quit, so a developer can walk to the spot.

## Why
The product promise is "where new players get stuck, quit, die or hit errors". Deaths and stalls
already have spots; quitting only shows as `gave_up` on each bot's line, with no place.

## Done means
- For every bot whose `endReason` is `gave_up`, Summary takes its last `path` point as the spot
  where it quit, groups spots into the same 16-stud squares as deaths, and prints
  `Gave up spots (x, z): near (8, 72) x2`, most first, top 3, then `N more elsewhere` for the rest.
- A bot that gave up with no path points is counted as `spot unknown xN`, so no quit disappears.
- No line when no bot gave up. Report format unchanged (`path` already exists).
- Unit tests pass (15 total, 20 with ship 006 and the top-3 follow-up). StyLua, Selene, luau-lsp pass.

## Playtest checks
1. Run bots -> if any bot line says `gave_up`, a `Gave up spots (x, z):` line appears.
2. Walk to the printed square in the edit window: it should be near where that bot's path ends
   (the last entry of `bots[n].path` in the saved report).

## Files in scope
- plugin/src/Summary.luau, tests/Summary.spec.luau

## Out of scope
- Bot behavior, the report format, what the bot was trying to reach when it quit.

## Reviews required
- reviewer (always)
- silent-failure-hunter: no (adds a line; hides nothing)

## Open questions
- None.
