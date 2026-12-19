# Ship 008: One window per run

Status: in-progress

## Goal
By default a run opens no extra Studio windows: one bot plays every persona in turn inside the
normal Play window, walking twice as fast on flat ground, and a full run takes at most about 4.5 minutes.

## Why (Alex, 2026-12-19)
Multiplayer tests open a server window plus one window per bot, and each one slows the computer
down. Roblox has no API for a hidden or shared-window multiplayer test (`StudioTestService` has
only `ExecuteMultiplayerTestAsync`, one window per client, and `ExecutePlayModeAsync`, one solo
Play session). Staff said in Aug 2026 that a focus-stealing fix is coming, not hidden windows.

## Done means
- `Config.Mode = "solo"` (default) runs `ExecutePlayModeAsync`. One player plays `goal_seeker`,
  then `explorer`, then `impatient`; between runs the server respawns it at spawn
  (`LoadCharacterAsync`) and starts a fresh record. Each persona has `TimeLimitSeconds` (90 s).
- `Config.TravelSpeed = 2`: bots walk 2x the game's WalkSpeed on level, path-found steps, and at
  the game's speed for every jump, height change and no-path walk (so the lava gap is judged at
  real speed). Stall and give-up timers are divided by the same factor. Report key `speed`.
- `Config.Mode = "multi"` keeps the old multiplayer run unchanged.
- Report format version 4 adds `mode`. Summary says `1 bot, 3 runs (one window)`, labels lines
  `Run N`, and says `Reached in only some runs` in solo.
- Coins count as reached only when the bot walks into them. Solo stat lines say the runs share one player.
- Bots really jump (`ChangeState(Jumping)`); at a drop the path planner routes into, they run
  to the edge, jump, and plan again. The practice lava gap is 18 studs (was 9, which a bot cleared).
- The explorer ends 10 s after its last target instead of using its whole time limit.
- Unit tests: 29 pass. StyLua, Selene, luau-lsp pass.

## Playtest checks
1. Click **Run bots** -> no extra windows open; Studio enters Play once and stops by itself
   within about 4.5 minutes (2 min 32 s on Alex's Mac, 2026-12-19).
2. Output header: `[AI Playtester] 1 bot, 3 runs (one window), ...` and lines `Run 1 (goal_seeker)`,
   `Run 2 (explorer)`, `Run 3 (impatient)`.
3. Every trap line still shows (Bonus Chest never reached, lava deaths, Gems error, both HUD lines,
   Shop hard to find).
4. After the run, no `__Playtester` scripts are left.
5. Set `Mode = "multi"` -> the old 4-window run still works.

## Files in scope
- plugin/src/Config.luau, Runner.luau, init.server.luau, Summary.luau, Payload/BotServer.luau,
  Payload/BotClient.luau, tests/Summary.spec.luau, docs/report-format.md

## Out of scope
- NPC (non-player) bots: game scripts give coins and prompts only to real players, so NPCs would
  miss real bugs.

## Reviews required
- reviewer (always), roblox-api-checker: yes (`ExecutePlayModeAsync`, `LoadCharacterAsync`)

## Open questions
- Does `GetTestArgs` return the args in a Play Solo server? The docs say yes.
