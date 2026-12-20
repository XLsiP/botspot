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
    "[AI Playtester] 3 bots, 125 s (limit 270 s), ended: all_bots_done",
    "  Never reached by any bot: Bonus Chest @ 0,89"
  ],
  "report": { "version": 4, "...": "the raw report" }   // docs/report-format.md or docs/report-format-web.md
}
```

The site shows `summary` as sent. It never writes findings of its own, so the page always matches
what the developer saw in Output or the terminal. The whole body may be at most 2 MB.

Keys are made in the site's Settings > Upload keys, belong to one workspace (personal or team),
and can be revoked there. The site stores only a SHA-256 of each key.

## Responses

| Status | Meaning |
| --- | --- |
| 201 | `{ "id": "...", "url": "https://<site>/w/<workspace>/reports/<id>" }` |
| 400 | Body isn't valid; `error` says which field |
| 401 | Missing, malformed, unknown or revoked key |
| 402 | The workspace is on Free; uploads need Pro or Studio |
| 413 | Body over 2 MB |
| 429 | More than 60 uploads in the last hour for this workspace |
| 500 | The site couldn't save it; try again |

Every error is `{ "error": "<sentence a developer can act on>" }`. Uploaders should print it as is.

## Not built yet

- Studio plugin: an "Upload last report" button (needs `HttpService` from a plugin, which asks the
  developer to allow the domain the first time).
- Web runner: an `--upload` flag reading the key from `PLAYTESTER_KEY`.
