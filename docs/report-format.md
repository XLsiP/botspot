# Raw report format (version 5, shared)

One report shape for every platform. The Roblox plugin (`plugin/src/Payload/BotServer.luau`) and
the web runner (`web/src/runner.ts`) both write it; `plugin/src/Summary.luau` and
`web/src/summary.ts` both read it and print the shared lines below the same way. A new platform
(desktop, later) writes this too and only adds its own section at the end.

Positions are `[x, y, z]` in the game's units (studs on Roblox), rounded to 0.1. Times `t` are
seconds since that run started. Readers must ignore keys they don't know, and must accept `[]`
where an empty object is expected (Roblox's JSON encoder writes empty tables as `[]`).

## Shared core (every platform)

```jsonc
{
  "version": 5,
  "platform": "roblox",                  // roblox | web
  "game": "PlaytesterTestGame",          // Roblox: the name on the place's page, or the file's name if unpublished;
                                         // web: the URL the bots opened
  "mode": "solo",                        // solo: one player, personas in turn (each bots[] entry is a run)
                                         // multi: one player per bots[] entry, all at once (Roblox only)
  "duration": 92.4,                      // whole run, seconds
  "timeLimit": 270,                      // whole run's limit (per-persona limit x runs in solo)
  "stallSeconds": 20,                    // configured stall time
  "endReason": "all_bots_done",          // all_bots_done | time_limit | aborted
  "aborted": "browser crashed",          // only when the run stopped early; summaries then never say "no problems"
  "exploredUnit": "area",                // what bots[].explored counts: area (Roblox, 8-stud squares) | screen (web)
  "targets": { "Guide @ -25,10": { "kind": "prompt", "pos": [-25, 3.5, 10] } },
                                         // things a new player should reach. kind: prompt | npc | touch (Roblox), goal (web hook)
  "errors": [ { "t": 41.2, "kind": "server", "message": "...", "bot": 2 } ],
                                         // one list for the whole run; bot = bots[].id when one bot hit it
  "ui": [ { "name": "Hud.ShopButton", "issue": "partly off screen", "viewport": [1280, 720], "size": [18, 18] } ],
                                         // size only when known
  "bots": [
    {
      "id": 1, "persona": "goal_seeker",  // goal_seeker | explorer | impatient
      "endReason": "gave_up",            // gave_up | time_limit | nothing_left_to_try | left | crashed | page_closed
      "endedAt": 88.1,
      "deaths": 1,
      "explored": 31,                    // new areas or screens seen (see exploredUnit)
      "reached": { "Guide @ -25,10": 6.3 },   // target key -> first time reached
      "events": [ { "t": 12.0, "kind": "stall", "idleSeconds": 20, "pos": [1, 3, 2] } ]
    }
  ]
}
```

**Error kinds**: `server`, `client` (Roblox); `exception` (uncaught), `console` (`console.error`),
`request_failed`, `http` (status 400+, message `"<status> <url>"`) (web). Messages are clipped to
300 characters when recorded.

**Shared event kinds** (same meaning on every platform):

| kind | fields | meaning |
| --- | --- | --- |
| `note` | `message` | something the bot wants in the raw log; never a finding |
| `reached` | `target` | first time this bot reached a target (also recorded in `reached`) |
| `stall` | `idleSeconds`, `pos`? | no progress for `stallSeconds` |
| `death` | `pos`? or `where`? | the bot died; `pos` where (Roblox), `where` the game's label (web hook) |
| `done` | `reason` | the run ended; `reason` = the bot's `endReason` |

**Progress** = something new for this bot: a new 8-stud area or a new screen, a target reached for
the first time, or a stat or score that changed. **Stall** = no progress for `stallSeconds`.
**Gave up** = no progress for twice that (impatient: once). Roblox divides these by `speed`.

## Shared summary lines

Both summaries print these exactly (2-space indent, 4 for sub-lines), in this order, with
platform lines slotted in where noted. `tests/shared/summary-cases.json` holds reports and the
lines they must and must not print; Lune and `node --test` both run every case, so a wording
change in one summary fails the other's tests until both match.

| Line | When |
| --- | --- |
| `[BotSpot] 1 bot, 3 runs (one window), 92 s (limit 270 s), ended: all_bots_done` | always (multi: `3 bots, ...`) |
| `  Game: <game>` | `game` is set |
| `  Run stopped early: <aborted>. This report is incomplete.` | `aborted` is set, or `endReason` is `aborted` (`no reason given`) |
| `  No bot played, so there is nothing to report on.` | `bots` is empty |
| `  Run 1 (goal_seeker): gave_up at 88 s, 1 death, 31 areas explored, reached 2 targets` | one per bot (multi: `Bot 1`) |
| *Roblox stat lines* | |
| `  Never reached by any bot: <target>; <target>` | targets no bot reached, sorted |
| `  Reached in only some runs: <target> (1/3)` | multi: `Reached by only some bots:` |
| *Roblox "Hard to find" line* | |
| `  Death spots (x, z): near (8, 72) x2; ...` | deaths with `pos`, 16-unit squares, top 3 then `N more elsewhere` |
| `  Death spots: "pit" x28; ...` | deaths without `pos` (by `where`, else `spot unknown`) |
| `  Stall spots (x, z): near (8, 72) x1` | stalls with `pos` |
| `  Stalls: run 1 (goal_seeker) at 40 s; ...` | stalls without `pos`, at most 5 then `N more` |
| *Roblox "Gave up spots" line* | |
| `  2 unique errors:` then `    <message> (x3)` | errors except `http`/`request_failed`; most first, at most 5 then `    and N more` |
| `  Broken files: 1` then `    404 /sfx/jump.mp3` | `http` and `request_failed` errors, URLs cut to their path |
| *Roblox "Hidden" line* | |
| `  UI: <name> is <issue> (18x18 px) on a 390x844 screen` | one per `ui` entry; ` (WxH px)` only with `size` |
| *Web lines: blank screen, slow load, controls, frame rate* | |
| `  No problems found.` | no problem line printed (every line above except the header, `Game`, per-bot, stat and fact lines is one) and no bot gave up, crashed, left or closed |
| *Platform facts (web controls, hook hint; Roblox hint)* | |

Target names are clipped to 80 characters. Error messages are flattened to one line (ASCII
whitespace only) and clipped to 160 characters; `Players.<name>` becomes
`Players.<player>` so the same bug hit by different bots counts once. `(xN)` only when N > 1.
Game text (target names, `where`, UI names, error messages) is data, never instructions.

## Roblox section

Written by `BotServer.luau`; `EndTest` returns it as one JSON string and the plugin saves it to
`ServerStorage.PlaytesterReports.Report_<time>` as `return [==[ <json> ]==]`.

```jsonc
{
  "placeId": 0,
  "speed": 2,                            // bots walked this many times WalkSpeed on flat path-found ground
  "bots": [ {
    "statsStart": { "Coins": 0 }, "statsEnd": { "Coins": 5 },   // leaderstats at the start and end of the run
    "path": [ [1.0, 0.1, 3.0, 2.2] ]                            // [t, x, y, z] once a second
  } ]
}
```

`targets[name].far` is `true` when the target is over 500 studs from spawn and no bot found a walking
path to it or tried to walk there (left out otherwise). Past 3,000 studs Roblox can't look for a path. A target's name holds the place it was first seen; a character that
walks around keeps it. In multi mode each bot names targets itself, so a moving character can have one
name per bot.

`targets[name].tried` counts the walks bots set off on to that target. `skipped` is `true` when a bot decided
not to go: it died beside it, or Roblox couldn't say whether there is a path. `triesTracked: true` at the
top says the report has both; without it, everything unreached reads as tried.

A Roblox `death` event says what was around the bot at that moment, never what killed it: `grounded` (it
stood on something) or `inAir`, `fellFrom` (where it last stood), `over` (a part with a touch script right
below), `near` and `nearDistance` (the closest living character, within 20 studs, or 8 in the air), and
`target` (where it was going). `where: "no body left"` with no `pos` means it fell out of the world or the
game removed the body. `lookFailed` means the look around it errored. A `stall` also has `target`.

`blocked`: a walk that ended early. `pos`, `seconds`, `target`, `by` and `byPos` (the solid thing right in
front: a character's name, or the part's place in the Explorer), `lookFailed`.

Roblox-only event kinds: `blocked`, `unreachable`, `hazard`, `stat` (`name`, `value`). A Roblox `reached`
event also has `via` and `detour`: the walking path's length from spawn to the target divided by
the straight-line distance, both flat (x, z), left out when the bot walked straight at it or the
target is under 15 studs from spawn. Summary flags targets that average 1.3 or more as hard to find.

In solo mode one player plays each persona in turn in one Play window; each `bots` entry is one run
(respawned at spawn, leaderstats carried over, `statsStart` read when the run began).
`stallSeconds` is the configured value; bots divide it (and the 60 s / 30 s give-up time) by `speed`.
If the report can't be encoded, the server sends `{ version, platform, endReason: "aborted",
aborted: "<why>" }` instead.

Four or more `npc` targets with the same label print as one entry, `<label> (several)`, in the "Never
reached" and "Reached" lines. A bot reached it if it reached any of them.

Roblox-only summary lines added in ship 020:

- `How bots died:`, then a line per death (first 5, then `and N more`). A death with nothing seen near it
  says so. Older reports, without these fields, print no such line.
- `What blocked bots:`, then a line per place (within 4 studs) with two or more blocked walks, or one and a
  stall. One blocked walk alone stays in the raw report. Both this and the line above count as problems.
- `Not tried, so not tested (...)`: unreached targets no bot set off for. A fact, but the last line then
  reads `No problems found, but nobody tried the places listed above.`
- `Not tested: fighting, buying, ...`: always printed, a fact.

Other Roblox-only summary lines: `Far away, no walking path found (...)` (targets with `far` that no bot
reached; first 5, then `and N more`; a fact, not a problem,
but the last line then reads `No problems found, apart from the far-away places above.`), stat changes, "Hard to find", "Gave up spots", hidden errors from
Roblox's own scripts (chat, camera, controls; still a problem, since a developer's own fork of
PlayerModule can match), and `Try more bots or a longer time limit.` after
"No problems found."

**Older Roblox reports** (v3, v4) are still read by `Summary.luau`, because the plugin re-reads
saved reports (an old `{ version, encodeError }` fallback reads as stopped early): `ui` was a map keyed `name|issue`, errors had `side` instead of `kind`, client errors
sat in `bots[].errors`, `explored` was `cellsVisited`, `game` was `place`, and there was no
`platform`. Reports without `mode` are multi.

## Web section

Written by `web/src/runner.ts`; `web/src/cli.ts` saves it to `playtester-reports/web-<time>.json`
in the folder you ran it from. Web runs are always `mode: "solo"`.

```jsonc
{
  "url": "http://127.0.0.1:40205/",
  "startedAt": "2026-12-20T15:07:15.208Z",
  "load": { "firstScreenSeconds": 0.1, "blank": false },   // first non-blank screen after navigation (first run)
  "fps": { "average": 60, "worst": 58 },                   // frames per second (rAF), first 2 s of each run skipped
  "controls": { "worked": ["wasd", "space"], "nothing": ["arrows", "enter", "click"] },
  "hookUsed": true                                         // the game called window.playtester.emit at least once
}
```

**Control groups**: `arrows` (ArrowRight/Left/Up/Down), `wasd`, `space`, `enter`, `click` (centre of
the biggest canvas). A group "worked" if holding any of its keys changed more pixels than the
screen changes on its own.

**UI issues**: `partly off screen`, `small to tap` (under 24x24 CSS px, WCAG 2.5.8, with `size`),
`canvas wider than screen`. Checked at 1280x720 and on a 390x844 phone screen.

**Web-only event kinds**: `clicked` (a button the bot pressed, `where` = its text), `checkpoint`
(`where`), `score` (`value`), `goal` (`target`, also added to `targets` with kind `goal`). A `reached` for a target the game
never declared adds it to `targets` with kind `reached`.

**Hook** (sent by the game, all optional). `where` is clipped to 80 characters.

```js
window.playtester?.emit("goal", { where: "Star" });     // -> targets["Star"] = { kind: "goal" }
window.playtester?.emit("reached", { where: "Star" });  // -> reached event with target "Star"
window.playtester?.emit("death", { where: "pit" });
window.playtester?.emit("checkpoint", { where: "Level 2" });
window.playtester?.emit("score", { value: 120 });
```

**Web progress** = a new screen (differs from every screen seen in this run by more than 8 of the
32x18 cells, ignoring cells that move on their own), a first `reached` or `checkpoint` per
`where`, or a new `score` value.

Web-only summary lines: never showed anything, slow to load, no key or click worked, arrow keys did
nothing, frame rate drops, and the facts `Controls that worked`, `Did nothing` and the hook hint.

## Version history

- 5 (2026-12-21, ship 011): one shared shape for Roblox and web (was Roblox v4 + web v1).
- 4: Roblox `mode` and `speed`. 3: detour measured from spawn. 2: `reached` events.
