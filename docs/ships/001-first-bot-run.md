# Ship 001: First bot run

Status: in-progress

## Goal
A Studio plugin button runs 4 bots through the practice game and prints where they got stuck.

## Done means
- Clicking **Run bots** starts a 4-player test, the bots move on their own, and the test ends by itself.
- The Output window shows the summary and `Full report saved to ServerStorage.PlaytesterReports.Report_...`.
- After the run, `ServerScriptService.__PlaytesterServer` and
  `StarterPlayer.StarterPlayerScripts.__PlaytesterBot` no longer exist.
- `/verify` passes: 7 Summary unit tests, StyLua, Selene, luau-lsp, banned APIs.

## Playtest checks
1. Open the practice game, click **Run bots** -> 4 test windows open, bots walk to coins and the Guide.
2. Wait up to 3 minutes -> windows close by themselves.
3. Output shows a line starting `Never reached by any bot:` or `Reached by only some bots:` that
   includes `Bonus Chest`.
4. Output shows `Death spots` near the lava (z between 60 and 72).
5. Output shows `UI: Hud.ShopButton is partly off screen` and `UI: Hud.HelpButton is small to tap`.
6. If any bot opened the chest, Output lists an error mentioning `Gems`.
7. Stop a run halfway by hand -> warning `The test ended without a report`, and the two
   `__Playtester` scripts are gone.

## Files in scope
- plugin/src/**
- testgame/src/**
- tests/**
- plugin.project.json, testgame.project.json, rokit.toml

## Out of scope
- The report website, LLM summaries, uploading reports

## Reviews required
- reviewer (always)
- roblox-api-checker: yes (StudioTestService, ProximityPrompt:InputHoldBegin)
- playtest-designer: yes
- security-auditor: yes (payload + remote)
- silent-failure-hunter: yes

## Open questions
- Does `ExecuteMultiplayerTestAsync` open one window per bot on Alex's machine, and is 4 smooth?
