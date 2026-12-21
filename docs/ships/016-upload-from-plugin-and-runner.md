# Ship 016: Upload a report from the plugin and the web runner

Status: in-progress

## Goal
A developer can send their last report to their account on the site from Studio (an "Upload
report" button) or from the terminal (`--upload`), and can try the whole flow on their own computer
with no Supabase or Stripe keys.

## Done means
- Plugin: a second toolbar button, **Upload report**, opens a small panel with the site address,
  the upload key and the game name, and an **Upload last report** button. It sends the newest
  report saved in `ServerStorage.PlaytesterReports` to `POST /api/reports` (`docs/upload-api.md`),
  with the same summary lines the run printed (rebuilt with `Summary.build` from the saved JSON).
- The key and site are kept in Studio's plugin settings (on the developer's computer, never in the
  place). Nothing is uploaded unless the developer clicks Upload.
- Success prints `[AI Playtester] Uploaded: <url>`; every failure prints the site's `error`
  sentence, or a plain sentence when the site can't be reached. Nothing fails silently.
- Pure logic lives in `plugin/src/Upload.luau` with Lune tests: site address check, key check,
  reading a saved report back, picking the newest report, building the body (summary capped to the
  API's limits), reading the response.
- Web runner: `--upload` sends the run's report after printing it; key from `PLAYTESTER_KEY`,
  site from `PLAYTESTER_SITE` (or `--site`), game name from `--game` (default: the folder name or
  the URL's host). A missing key fails before the run starts. `node --test` covers it.
- `site/`: `npm run mock-upload` starts a local stand-in for the upload API on port 3000 that
  checks bodies with the real `parseUpload`, accepts any well-formed key, keeps reports in
  `site/.mock-reports/`, and shows them at `/w/local` and `/w/local/reports/<id>` as text.
- `docs/local-testing.md` explains the three ways to test: mock server (no accounts), a free
  Supabase project with `npm run dev`, and local Supabase (`supabase start`). Includes the SQL line
  that puts a space on Pro without Stripe.
- Reports page empty state and Settings say how to upload from Studio and the terminal.
- StyLua, Selene, luau-lsp, Lune tests, `web` tests + typecheck, `site` tests + typecheck + build pass.

## Playtest checks
Alex, in Studio, with `cd site && npm run mock-upload` running:
- Run bots once, then click **Upload report**, paste any key shaped like `apt_` + 43 letters, site
  `http://localhost:3000`, click **Upload last report**. Studio asks to allow `localhost` the first
  time -> allow -> Output shows `[AI Playtester] Uploaded: http://localhost:3000/w/local/reports/<id>`
  and that page shows the same lines as Output.
- Clear the key box and click Upload -> `[AI Playtester] Paste your upload key first ...`
- Stop the mock server and upload -> `[AI Playtester] Couldn't reach http://localhost:3000 ...`
- Terminal: `cd web && PLAYTESTER_KEY=apt_<43 chars> PLAYTESTER_SITE=http://localhost:3000 node src/cli.ts practice-game --upload`
  -> last line `[AI Playtester] Uploaded: ...`

## Files in scope
- plugin/src/init.server.luau, plugin/src/Config.luau, plugin/src/Upload.luau (new), plugin/src/UploadPanel.luau (new)
- tests/Upload.spec.luau (new)
- web/src/cli.ts, web/src/upload.ts (new), web/test/upload.test.ts (new), web/README.md
- site/scripts/mock-upload.ts (new), site/package.json, site/app/w/[ws]/page.tsx,
  site/app/w/[ws]/settings/page.tsx, site/app/globals.css, site/public/AIPlaytester.rbxm (rebuilt), site/test/*
- .claude/agent-memory/ (reviewers' notes)
- docs/upload-api.md, docs/local-testing.md (new), docs/decisions.md, docs/ships/016-*.md,
  .gitignore, CLAUDE.md, README.md

## Out of scope
- Deploying anything (Alex deploys to Vercel at the very end)
- Changing the report format or the upload API contract
- Uploading older reports from a list (only the newest one)

## Reviews required
- reviewer (always)
- roblox-api-checker: yes (HttpService:RequestAsync from a plugin, plugin settings, dock widget)
- playtest-designer: no (no bot behavior or Summary change)
- security-auditor: yes (uploads, keys)
- silent-failure-hunter: yes (upload errors must reach Output)

## Open questions
- The live site's address. Until it exists, both tools default to `http://localhost:3000`; change
  `Config.UploadSite` and the runner's default when the domain is picked.
