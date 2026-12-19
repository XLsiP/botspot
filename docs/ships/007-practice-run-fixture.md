# Ship 007: A unit test that checks every practice-game trap

Status: in-progress

## Goal
`lune run tests/run` fails if the summary would stop showing any trap in CLAUDE.md's trap list.

## Done means
- `tests/PracticeRun.spec.luau` holds one report shaped like a normal practice-game run and checks:
  Bonus Chest never reached, deaths near the lava, one unique `Gems` error with chat's error hidden,
  both HUD lines, Shop hard to find (Guide and coins not), the impatient bot's quit spot, the Coins line.
- No production code changes. Unit tests: 26 pass. StyLua passes.

## Playtest checks
- None (this proves the summary, not the bots; the Studio run still does that).

## Files in scope
- tests/PracticeRun.spec.luau, docs/ships/007-practice-run-fixture.md

## Reviews required
- reviewer (always)

## Open questions
- None.
