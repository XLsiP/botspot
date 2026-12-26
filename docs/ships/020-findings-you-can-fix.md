# Ship 020: Findings you can fix

Status: in-progress

## Goal
A finding says enough for a person or an AI to find the cause: the exact place, what was there, and where
the bot was going.

## Why
On 2026-12-26 an AI fixed a copy of Hollow Suns from the report alone. Nothing improved, because the report
rounded the stuck spot to a 16-stud square, didn't say what was near a death, and ranked a boss and a hidden
chest that no bot may even have tried as the top problem.

## Done means
- Blocked walks are printed with the exact place, the solid thing in front, the target, and the runs.
- Each death is printed with what was seen: in the air or standing, last solid ground, the closest character.
- The report never names a killer or a cause, and a look that failed says so.
- Targets no bot set off for are apart from targets nobody could reach.
- Every Roblox report says that fighting, buying and menus aren't tested.
- The report page and the AI brief carry all of it.
- Unit tests, StyLua, Selene, luau-lsp and the site checks pass.

## Playtest checks
Open the practice game, run the bots.
1. `What blocked bots:` lists a place near (39, 25), `against Gatekeeper`, on the way to `Old Well`.
2. `How bots died:` lists `in the air ... over Lava`, and `no body left` for falls toward the `Lost Crate`.
3. If a bot dies near (-50, -50), its line says `Angry Guard close by`.
4. `Never reached by any bot:` has Bonus Chest, Lost Crate and Old Well.
5. The older traps still show.

## Files in scope
- plugin/src/Payload/BotClient.luau, plugin/src/Payload/BotServer.luau, plugin/src/Summary.luau
- site/lib/readable.ts, site/test/lib.test.ts, tests/Summary.spec.luau
- testgame/src/ServerScriptService/Game.server.luau
- docs, CLAUDE.md (trap list), site/public/BotSpot.rbxm (rebuilt)

## Out of scope
- Bots that step around things as a person would, fight, or press buttons.
- The web runner: it has no walking or characters.

## Reviews required
- reviewer (always)
- roblox-api-checker: yes (Blockcast)
- playtest-designer: no (traps written with the change)
- security-auditor: yes (new remote messages)
- silent-failure-hunter: yes

## Open questions
- None.
