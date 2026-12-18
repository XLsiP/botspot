# Ship 003: Every practice-game trap can be caught

Status: in-progress

## Goal
The Gems error and the hidden shop door both show up in a normal bot run.

## Why (run of 2026-12-18 13:10)
- The Gems bug sat in the Bonus Chest, which no bot can reach on purpose (the gap is the other
  trap), so the error never fired.
- With pathfinding fixed (ship 002), all 4 bots found the shop's back door, so "reached by fewer
  bots" can't show it. A bot always finds a door; what gives the door away is the long walk around.

## Done means
- The Gems bug lives in a new `Daily Reward` crate at (-30, -25) near spawn. The Bonus Chest now
  works (gives 10 coins).
- Bots add `detour` (walking path length / straight line, flat, targets 15+ studs away) to
  `reached` events. Report format is version 2 and `docs/report-format.md` says so.
- Summary prints `Hard to find (walk much longer than a straight line): <target> (<n>x, <k> bots)`
  for targets averaging 1.3x or more, longest first.
- New Summary unit tests pass (9 total). StyLua, Selene, luau-lsp pass.

## Playtest checks
1. Click **Run bots** -> test ends by itself.
2. Output lists `1 unique error:` with a line mentioning `Gems`.
3. Output has a `Hard to find` line that lists `Shop @ 35,-33`, and not `Guide @ -25,10`.
4. `Never reached by any bot:` still lists `Bonus Chest`. Death spots near the lava, both UI lines.

## Files in scope
- testgame/src/ServerScriptService/Game.server.luau
- plugin/src/Payload/BotClient.luau, plugin/src/Summary.luau, plugin/src/Runner.luau
- tests/Summary.spec.luau, docs/report-format.md, CLAUDE.md (trap list)

## Out of scope
- New event kinds, the report site.

## Reviews required
- reviewer (always)
- roblox-api-checker: no (no new engine APIs)
- playtest-designer: yes (trap moved)
- security-auditor: no
- silent-failure-hunter: no

## Open questions
- 1.3x is a first guess from the map's geometry (spawn to shop is about 1.4x around the hut). Tune
  after a few runs.
