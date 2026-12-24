# Ship 017: BotSpot redesign and logo

Status: done (awaiting review)

## Goal
Every page of the site shares one dark BotSpot look, with a logo, based on the references Alex
sent: Spotify (plan cards), Replit and Meta Muse (sign-in), Linear (the app).

## Done means
- A BotSpot logo as inline SVG, used in the header, sign-in, plan cards, favicon and phone icon.
- Landing page, sign-in, reports, report, settings and 404 all use the tokens in `site/DESIGN.md`.
- Plan cards show only facts from `site/lib/plans.ts`: no trial or discount is promised.
- Signed-in app: sidebar with space switcher, Reports, Settings and one link per game.
- Nothing a page could do before is lost: filter by game, history, raw download, delete, keys,
  team, billing, sign out.
- Settings is three sections (Plan, Upload keys, Team), each a card with rows, not loose forms.
- Users see "BotSpot" everywhere: site, plugin toolbar, Output lines, web runner, download file name.
- The landing page shows four problems as full-screen looping animations, each with the report lines it came from.
- Install is three color tiles, each with a picture of that step in Studio and the download button in the first.
- The logo bot does a trick when clicked, clears and retypes its name on scroll, and each install picture plays on scroll and replays on hover or tap. All of it is off under reduced motion.
- Scene videos load only when on screen, can be paused, and stay a still picture under reduced motion.
- Red, blue, yellow and grays on the whole site. In the interface red never marks a problem; yellow does.
- Report lines on the landing page match what the plugin prints. Text from games is still rendered as text.
- No sideways scroll at 390 px; keyboard focus is visible; reduced motion is respected.
- `npm test`, `npm run typecheck` and `npm run build` pass in `site/`.

## Playtest checks
In Studio: delete `AIPlaytester.rbxm` from the Plugins folder, run
`rojo build plugin.project.json --plugin BotSpot.rbxm`, restart Studio.
- The Plugins tab has the Plugins Folder button, and Run bots and Upload report look like the pictures in "Install in two minutes".
- Plugins tab -> one toolbar called BotSpot, no AI Playtester.
- Open the practice game, click Run bots -> Output lines start with `[BotSpot]`.
- Click Upload report -> the panel opens. Paste the key again if the box is empty.

Alex checks in a browser (`cd site && npm install && npm run dev`):
- http://localhost:3000 -> the new landing page; each of the four scenes plays when it fills the screen.
- `/login` -> one centered field; the bot peeks in from the side, then settles in the middle of the headline; the emailed link still signs you in.
- `/dashboard` -> sidebar and report list; open a report, filter by a game, open Settings.

## Files in scope
- site/app/**, site/lib/plans.ts, site/lib/workspaces.ts, site/public/art/, site/public/video/, site/scripts/preview-html.mjs
- site/lib/safeNext.ts + its test (open redirect found in review), site/app/login/actions.ts
- plugin/src (text only), plugin.project.json, web (text only), tests (expected prefix), site/public/BotSpot.rbxm
- .gitignore, site/scripts/build-plugin.mjs, site/test/lib.test.ts (file name and prefix)
- README.md, docs/report-format.md, docs/upload-api.md, docs/local-testing.md, .claude/rules/luau.md, .claude/skills/verify
- site/DESIGN.md, docs/decisions.md, docs/ships/017-*.md, CLAUDE.md

## Out of scope
- Renaming the repo or internal ids (saved settings, `PLAYTESTER_KEY`, `apt_` keys, the `ai-playtester-web` package, inserted instance names)
- Prices, trials, Google sign-in
- Database, billing and upload logic

## Reviews required
- reviewer (always)
- roblox-api-checker: no
- playtest-designer: no
- security-auditor: yes (website)
- silent-failure-hunter: no (plugin changes are text only)

## Open questions
- None
