# Ship 010: Bots for browser games (the indie version)

Status: done (awaiting review)

## Goal
An indie developer can point one command at their browser game (a folder or a localhost URL) and
get the same kind of "first few minutes" report the Roblox plugin gives: where bots got stuck,
which controls did nothing, errors, broken files, slow loading, and buttons that are off screen
or too small.

## Why (Alex, 2026-12-20)
"Start setting up the indie version of the tool." Most games people vibe code outside Roblox run
in a browser (Phaser, Three.js, PixiJS, plain canvas), and Godot, Unity and GameMaker all export to
HTML5. A browser runner reaches all of them with one adapter, and Playwright drives real mouse and
keyboard input, so bots play like players. Desktop builds and an AI "brain" come in later ships
(see the universal design doc).

## Done means
- `node web/src/cli.ts <folder-or-url>` opens the game in one hidden (headless) browser, plays
  `goal_seeker`, `explorer` and `impatient` in turn, prints a summary, and saves the raw report to
  `playtester-reports/web-<time>.json` in the current folder. Nothing is uploaded.
- A folder is served by a built-in local server (no path escapes the folder). A URL must be
  localhost, 127.0.0.1 or ::1 unless `--i-own-this-game` is given.
- Bots press Play/Start buttons like a player, learn which keys move the screen (arrows, WASD,
  Space, Enter, clicks), and report keys that did nothing.
- Progress = a screen the bot hasn't seen before (16x9 thumbnail) or a hook event. Stall = no
  progress for `stallSeconds`. Gave up = no progress for 2x that (impatient: 1x).
- Errors: uncaught exceptions, `console.error`, failed requests and HTTP 4xx/5xx, each counted once.
- Layout check at desktop (1280x720) and phone (390x844): buttons partly off screen, buttons under
  24x24 CSS px (WCAG 2.5.8), a canvas wider than the phone screen.
- Load time to the first non-blank screen; average and worst frames per second.
- Optional one-line hook: a game may call `window.playtester?.emit("death", { where: "pit" })`.
  Kinds: `death`, `checkpoint`, `score`, `reached`. Anything else is ignored; text is clipped.
- `web/src/summary.ts` is pure and has `node --test` unit tests. `tsc --noEmit` passes.
- The practice game `web/practice-game/` has traps, and a real run catches every one:
  - Gap after the first platform is too wide: deaths at "pit", "Star" never reached
  - Treasure chest throws `Cannot read properties of undefined (reading 'gems')`
  - `sfx/jump.mp3` is missing (404)
  - Settings button is 18x18; Shop button hangs off the right edge
  - Arrow keys do nothing (only WASD moves): "Keys that did nothing" lists the arrows

## Playtest checks
No Studio needed. In the repo:
1. `cd web && npm install`
2. `npm run practice` -> summary prints within about 4 minutes and lists every trap above.
3. `ls playtester-reports/` -> one new `web-*.json`.

## Files in scope
- web/** (new), docs/ships/010-web-game-bots.md, docs/report-format-web.md (new),
  docs/decisions.md, CLAUDE.md (structure + commands), README.md (one section)

## Out of scope
- Roblox plugin code. Desktop (.exe/.app) games. An LLM brain. Uploading reports. The landing page.

## Reviews required
- reviewer (always)
- roblox-api-checker: no (no Roblox APIs)
- playtest-designer: no (web practice game is in this ship; traps listed above)
- security-auditor: yes (local server, URL guard, game text in the report)
- silent-failure-hunter: yes (runner must never print a clean report after a crash)

## Open questions
- Package name and whether to publish to npm (needed for `npx`). Not decided; runs from the repo for now.
