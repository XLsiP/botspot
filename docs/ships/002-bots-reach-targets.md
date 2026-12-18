# Ship 002: Bots reach the Guide and the Shop

Status: in-progress

## Goal
Bots can walk up to targets that sit inside a solid part (an NPC's body, a shop counter), and the
UI check stops flagging buttons that draw nothing.

## Why (from the first real run, 2026-12-18)
- All 4 bots got within 2 studs of the Guide, then logged `unreachable ... blocked`: the last
  path waypoint is inside the Guide's body, so `MoveTo` never finishes.
- All 4 bots logged `Shop ... no_path`: pathfinding has no path to a point inside the counter.
- `UI: Chat.MessageMode is small to tap (0x0 px)`: a hidden Roblox chat button with zero size.

## Done means
- `walkTo` stops as soon as the bot is within 6 studs of the goal (prompts work from 10), including
  when `MoveTo` times out against the target itself.
- When there is no path to the target, the bot tries 8 spots 5 studs around it before giving up.
- Buttons with zero width or height are skipped by the UI check.
- StyLua check, Selene, luau-lsp and the 7 unit tests pass.

## Playtest checks
1. Open the practice game, click **Run bots** -> test ends by itself within ~3 minutes.
2. `Never reached by any bot:` no longer lists `Guide`.
3. `Shop` is reached by at least one bot, or appears under `Reached by only some bots:`.
4. No `UI: Chat.` line. `Hud.ShopButton` and `Hud.HelpButton` lines still appear.
5. `Bonus Chest` is still never reached and `Death spots` are still near the lava.

## Files in scope
- plugin/src/Payload/BotClient.luau
- plugin/src/init.server.luau (the playtest-window fix from the same branch)
- plugin/src/Payload/BotServer.luau (time limit starts once all bots joined; test windows may each wait at a sign-in prompt)

## Out of scope
- The practice game's traps (unchanged).
- Report format (no new keys or event kinds).

## Reviews required
- reviewer (always)
- roblox-api-checker: no (no new engine APIs)
- playtest-designer: no (no trap changes)
- security-auditor: no
- silent-failure-hunter: no

## Open questions
- The Gems error trap can only fire if a bot opens the chest, and the chest's gap is too wide on
  purpose, so this trap is never proven. Move the Gems bug to a reachable prompt?
