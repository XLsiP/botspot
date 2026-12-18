# Ship 004: Hide errors from Roblox's own scripts

Status: in-progress

## Goal
The summary's error list shows only the developer's bugs, not failures in scripts Roblox puts
into every game.

## Why (runs of 2026-12-18)
Two runs in a row listed `Players.<player>.PlayerScripts.ChatScript:116: Error calling SetCore
CoreGuiChatConnections ...`, which is Roblox's legacy chat failing, not the game.

## Done means
- Summary skips errors whose path names a Roblox default script (`ChatScript`,
  `ChatServiceRunner`, `BubbleChat`, `PlayerModule`, `PlayerScriptsLoader`, `RbxCharacterSounds`)
  or starts with `CoreGui.` / `CorePackages.`, matched as a whole path segment.
- When any are skipped, Summary prints `Hidden: <n> errors from Roblox's own scripts (chat, camera, controls)`,
  so nothing disappears silently. The raw report is unchanged and keeps every error.
- Unit tests: 12 pass. StyLua, Selene, luau-lsp pass.

## Playtest checks
1. Run bots -> the error list has the `Gems` line and no `ChatScript` line.
2. If the chat error happened, a `Hidden: ... from Roblox's own scripts` line appears.

## Files in scope
- plugin/src/Summary.luau, tests/Summary.spec.luau

## Out of scope
- Report format (unchanged), bot behavior, engine messages like `MeshContentProvider failed`.

## Reviews required
- reviewer (always)
- silent-failure-hunter: yes (hides lines from the summary)

## Open questions
- None.

## Added after Alex's run of 2026-12-18 22:31 UTC: detour measured from spawn
That run flagged `Coin4` as hard to find (1.3x). Every bot reached Coin4 right after the Shop, so
the walk back out of the hut's back door was charged to the coin. `detour` is now the walking path
from the bot's spawn point to the target over the straight line, computed when the target is
reached. Report format goes to version 3 (`Runner.luau`, `docs/report-format.md`).

Extra playtest check: the `Hard to find` line lists the Shop and no coins.
Extra files in scope: plugin/src/Payload/BotClient.luau, plugin/src/Runner.luau, docs/report-format.md
