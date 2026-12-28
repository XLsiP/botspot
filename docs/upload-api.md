# Report upload API

How the Studio plugin and the web runner send a report to someone's account. Uploading is always
the developer's choice (a button or a flag), never automatic: reports stay on their machine until
they upload one.

## Request

```
POST https://<site>/api/reports
Authorization: Bearer apt_<43 characters>
Content-Type: application/json
```

```jsonc
{
  "platform": "roblox",          // "roblox" or "web"
  "game": "Obby Tycoon",         // 1 to 100 characters; groups the history
  "summary": [                   // the exact lines the tool printed, 1 to 300, each up to 1000 characters
    "[BotSpot] 3 bots, 125 s (limit 270 s), ended: all_bots_done",
    "  Never reached by any bot: Bonus Chest @ 0,89"
  ],
  "report": { "version": 5, "...": "the raw report" }   // docs/report-format.md (shared by Roblox and web)
}
```

## The plugin with a key inside

```
GET https://<site>/api/plugin
Authorization: Bearer apt_<43 characters>
```

Answers 200 with `BotSpot.rbxmx`: the plugin, with that key in its `SetupKey` module, so its upload panel is filled in
the first time it opens. 401 if the key is missing, unknown or revoked. The setup prompt (`site/lib/setupPrompt.ts`)
tells an AI to download this. The file holds a key, so it's as private as the key.

## What the site does with it

The site rewords `summary` into one numbered list (`site/lib/readable.ts`) and shows it two ways: a
plain-English page, and a short brief to copy to the developer's AI. "F2" is the same finding in both.
It never looks for problems of its own: every finding comes from a printed line, a line it doesn't know
is passed on as it was, and the page still shows exactly what was printed. `site/lib/compare.ts` reads the same
lines to compare a game's tests from before and after a fix. The whole body may be at most 2 MB.

Keys are made in the site's Settings > Upload keys, belong to one workspace (personal or team),
and can be revoked there. The site stores only a SHA-256 of each key.

## Responses

| Status | Meaning |
| --- | --- |
| 201 | `{ "id": "...", "url": "https://<site>/w/<workspace>/reports/<id>" }` |
| 400 | Body isn't valid; `error` says which field |
| 401 | Missing, malformed, unknown or revoked key |
| 402 | The workspace is on Free while paid plans are open; uploads need Pro or Studio |
| 409 | Before paid plans open: the workspace already holds 30 reports |
| 413 | Body over 2 MB |
| 429 | More than 60 uploads in the last hour for this workspace |
| 500 | The site couldn't save it; try again |

Every error is `{ "error": "<sentence a developer can act on>" }`. Uploaders should print it as is.

## Uploaders

- **Studio plugin:** the **Upload report** toolbar button opens a panel (site, key, game name).
  **Upload last report** sends the newest report in `ServerStorage.PlaytesterReports`, with the
  summary lines rebuilt from it by `Summary.build` (the same lines the run printed). The key and site
  are kept in Studio's plugin settings on that computer, never in the place. Studio asks the
  developer to allow the site's domain the first time. Code: `plugin/src/Upload.luau` (pure, tested)
  and `plugin/src/UploadPanel.luau`.
- **Web runner:** `--upload` after a run; key from `PLAYTESTER_KEY`, site from `--site` or
  `PLAYTESTER_SITE`, game from `--game` (default the folder name or the URL's host). A bad key or
  address fails before the run starts. Code: `web/src/upload.ts`.

Both default to the live site, `https://botspothq.netlify.app`. To try them without any
accounts, see `docs/local-testing.md` (`npm run mock-upload` in `site/`).
