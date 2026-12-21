# Ship 011: One shared report for Roblox and web

Status: done (awaiting review)

## Goal
The Roblox plugin and the web runner write the same report shape (version 5), and both summaries
print the same lines for the same findings, so the two adapters can't drift apart.

## Why (universal plan, 2026-12-20)
Ship 010 gave the web runner its own report (web v1) next to Roblox's (v4). They already mean the
same things (personas, deaths, targets reached, stalls, give-ups, errors, UI problems) under
different keys and with different wording. The plan is one core and a thin adapter per platform;
this ship does the report and summary part of that core. Next platform (desktop) then only has to
write version 5.

## Done means
- `docs/report-format.md` describes version 5 once: a shared core every platform writes, then a
  short Roblox section and a web section for platform-only keys. `docs/report-format-web.md` is a
  one-line pointer to it.
- Shared core: `version` 5, `platform`, `game`, `mode`, `duration`, `timeLimit`, `stallSeconds`,
  `endReason`, optional `aborted`, `exploredUnit`, `targets` (map), `errors` (one list, each with
  `kind` and optional `bot`), `ui` (a list), `bots` (each with `id`, `persona`, `endReason`,
  `endedAt`, `deaths`, `explored`, `reached`, `events`). Shared event kinds `note`, `reached`
  (`target`), `stall`, `death`, `done` (`reason`) mean the same on both platforms.
- The site keeps working unchanged: `version`, `bots` and `duration` stay top-level
  (`site/lib/upload.ts` reads only those).
- `BotServer.luau` writes version 5 (`Runner.luau` sends 5). Client errors move from
  `bots[].errors` to the top-level `errors` with `kind = "client"` and `bot = <id>`; `ui` is a
  list; `cellsVisited` becomes `explored`; `place` becomes `game`.
- `web/src/runner.ts` writes version 5: bots get `id`, `deaths`, `explored` (was `screensSeen`),
  `reached`; the game's `goal` hooks become `targets`; `reached` events carry `target`;
  `done` events carry `reason`; errors carry `bot` instead of `persona`; top-level `game`,
  `mode = "solo"`, `endReason`, `exploredUnit = "screen"`.
- Shared summary lines, written the same by `Summary.luau` and `web/src/summary.ts`: per-bot line,
  never reached, reached by only some, death spots (by position or by label), stalls (by position
  or by run), errors (with counts, at most 5 then "and N more"), broken files, UI, run stopped
  early, no problems found. Listed with their exact wording in `docs/report-format.md`.
- One set of shared cases, `tests/shared/summary-cases.json` (v5 reports + lines that must and
  must not appear), is checked by both Lune (`tests/SharedCases.spec.luau`) and `node --test`
  (`web/test/shared.test.ts`). Changing one summary's shared wording breaks the other's tests.
- `Summary.luau` still reads older Roblox reports (v3/v4: `ui` map, `side`, `bots[].errors`,
  `cellsVisited`, `place`), because the plugin's upload button re-summarizes saved reports.
- Every trap in CLAUDE.md still shows in the summary (PracticeRun.spec.luau passes with a v5 copy
  of the practice run and the old v3 one). The web practice game still shows all 7 traps.
- `lune run tests/run`, StyLua, Selene, luau-lsp, `npm test` and `npm run typecheck` in `web/` pass.

## Playtest checks
Studio (Alex):
1. `rojo build plugin.project.json --plugin AIPlaytester.rbxm`, open `testgame.rbxl`, click Run bots.
   -> Output header `[AI Playtester] 1 bot, 3 runs (one window), ...`, then `  Game: PlaytesterTestGame`,
   and every trap: lava deaths (`Death spots (x, z): ...` around z 60 to 78), `Never reached by any
   bot: Bonus Chest @ 0,89`, `1 unique error:` with `Gems`, `UI: Hud.ShopButton is partly off
   screen`, `UI: Hud.HelpButton is small to tap`, `Hard to find ...: Shop @ 35,-33`.
2. Open the saved `ServerStorage.PlaytesterReports.Report_<time>`: `"version":5`,
   `"platform":"roblox"`, `"ui":[...]` is a list, client errors carry `"kind":"client"`.
Web (no Studio): `cd web && npm run practice` -> lists all 7 practice-game traps; the saved
`playtester-reports/web-*.json` has `"version": 5`.

## Files in scope
- docs/ships/011-shared-report.md, docs/report-format.md, docs/report-format-web.md,
  docs/decisions.md (one entry)
- plugin/src/Summary.luau, plugin/src/Runner.luau (version number only),
  plugin/src/Payload/BotServer.luau
- tests/Summary.spec.luau, tests/PracticeRun.spec.luau, tests/SharedCases.spec.luau (new),
  tests/shared/summary-cases.json (new)
- web/src/report.ts, web/src/runner.ts, web/src/summary.ts, web/test/summary.test.ts,
  web/test/shared.test.ts (new)

## Out of scope
- Anything the upload ship (016, branch `claude/project-thread-5gzl6b`) changes:
  `plugin/src/init.server.luau`, `Config.luau`, `Upload*.luau`, `web/src/cli.ts`, `web/src/upload.ts`,
  `site/**`, `docs/upload-api.md`. Their upload body stays as is; only `report.version` becomes 5.
- Bot behavior (`BotClient.luau`, `web/src/bot.ts`). New findings. The site reading report keys.
- A literal single summary module: the plugin runs Luau in Studio and the runner runs TypeScript in
  Node, so the shared part is one written contract plus one set of cases both must pass.

## Reviews required
- reviewer (always)
- roblox-api-checker: no (no new engine APIs)
- playtest-designer: no (no bot behavior or trap changes; existing traps re-checked by fixtures)
- security-auditor: no (no remotes, uploads or site changes; BotServer validation unchanged)
- silent-failure-hunter: yes (BotServer and Summary change; a dropped error must never read clean)

## Open questions
- None blocking. Alex may prefer the web summary's old wording for some lines; the shared wording
  follows the Roblox lines Alex has been reading in Studio.
