# Ship 018: Big-game fixes

Status: in-progress

## Goal
A run on a large game gives a report a person can read, with no made-up walking in the sky.

## Why
Three runs on Hollow Suns (5 worlds, 90 enemies) on 2026-12-24 showed three faults: the explorer
climbed to about 3,500 studs, one walking enemy was listed as dozens of targets (261 to 442 targets
from 68 names), and other worlds 4,000 studs away were listed as missed. The "Never reached" line was
up to 8,000 characters.

## Done means
- A bot only jumps when it is standing on something.
- A target keeps the key it got when first seen, wherever it walks. Four or more characters with one
  name print as one entry, `Wolf (several)`, reached if any of them was.
- A target over 500 studs from both spawn and the bot is walked to only after a walking path from spawn
  is found. With none (or over 3,000 studs, Roblox's pathfinding limit), the raw report marks it
  `far: true` and the summary lists it on its own line, not as missed. Once a bot does walk at it, it
  counts like any other target. If Roblox fails to answer three times, it counts as never reached.
- With far places listed, the last line never says a plain "No problems found."
- Waiting for the far check never counts as a stall, and never lasts over 20 s.
- The far line never disappears silently: it names five and counts the rest.
- Traps in the practice game: `Lost Crate` (off the edge), `Far Shop` (1,000 studs away), `Later World` (4,000), five
  `Wanderer`s that never stand still.
- Unit tests, StyLua, Selene and luau-lsp pass.

## Playtest checks
Open the practice game, run the bots.
1. `Never reached by any bot:` lists `Lost Crate @ -150,0`, and not `Far Shop` or `Later World`.
2. `Far away, no walking path found ...: Far Shop @ 1000,0; Later World @ 4000,0`.
3. Wanderers appear only as `Wanderer (several)`, or not at all when every run reached one.
4. No bot leaves the ground for more than a jump. In the saved report no `path` height is above 20.
5. The older traps still show: Bonus Chest, the Gems error, Shop hard to find, both button lines.

## Files in scope
- plugin/src/Payload/BotClient.luau, plugin/src/Payload/BotServer.luau, plugin/src/Summary.luau
- testgame/src/ServerScriptService/Game.server.luau, tests/Summary.spec.luau
- docs/report-format.md, docs/decisions.md, CLAUDE.md (trap list)
- site/public/BotSpot.rbxm (the download, rebuilt)

## Out of scope
- One character counted twice (as a person and as a prompt), enemies counted as goals, saying plainly
  that no bot made progress, short snags. They come next.
- The web runner: it has no walking, characters or distances.

## Reviews required
- reviewer (always)
- roblox-api-checker: no (no new engine API)
- playtest-designer: no (traps written with the change)
- security-auditor: yes (new remote message)
- silent-failure-hunter: yes

## Open questions
- None.
