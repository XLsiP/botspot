# Raw report format (version 4)

`BotServer` builds this table, `EndTest` returns it as one JSON string, and the plugin saves it
to `ServerStorage.PlaytesterReports.Report_<time>` as `return [==[ <json> ]==]`.
Positions are `[x, y, z]` in studs, rounded to 0.1. Times `t` are seconds since the test started.

```jsonc
{
  "version": 4,
  "mode": "solo",                        // solo | multi (new in version 4)
  "speed": 2,                            // travel speed factor, 1 to 4 (new in version 4)
  "place": "PlaytesterTestGame", "placeId": 0,
  "timeLimit": 180, "stallSeconds": 20,
  "endReason": "all_bots_done",          // or "time_limit"
  "duration": 92.4,
  "targets": { "Guide @ -25,10": { "kind": "prompt", "pos": [-25, 3.5, 10] } },  // kind: prompt | npc | touch
  "ui": { "Hud.ShopButton|partly off screen": { "name": "Hud.ShopButton", "issue": "partly off screen", "viewport": [1280, 720] } },
  "errors": [ { "t": 41.2, "side": "server", "message": "..." } ],
  "bots": [
    {
      "id": 1, "persona": "goal_seeker",
      "endReason": "nothing_left_to_try",  // gave_up | time_limit | left | nothing_left_to_try
      "endedAt": 88.1, "deaths": 1, "cellsVisited": 31,
      "reached": { "Guide @ -25,10": 6.3 },            // target key -> first time reached
      "statsStart": { "Coins": 0 }, "statsEnd": { "Coins": 5 },
      "errors": [ { "t": 50.0, "side": "client", "message": "..." } ],
      "path": [ [1.0, 0.1, 3.0, 2.2] ],                 // [t, x, y, z] once a second
      "events": [ { "t": 12.0, "kind": "stall", "pos": [1, 3, 2], "idleSeconds": 20 } ]
    }
  ]
}
```

Event kinds in `bots[].events`: `note`, `reached`, `unreachable`, `hazard`, `stall`, `death`,
`stat`, `done`. Empty objects may encode as `[]`; readers must accept both.

A `reached` event looks like
`{ "t": 24.1, "kind": "reached", "target": "Shop @ 35,-33", "via": "path", "detour": 1.4 }`.
`detour` is the walking path's length from the bot's spawn point to the target, divided by the
straight-line distance, both measured flat (x, z). Version 3 measures from spawn; version 2
measured from the bot's previous stop, which blamed one building's detour on the next target.
It is left out when the bot walked straight at the target or the target is under 15 studs from
spawn. Summary flags targets that average 1.3 or more as hard to find.

`mode` (new in version 4): `solo` means one player played each persona in turn in one Play
window; each entry in `bots` is one run (same player, respawned at spawn, leaderstats carried
over, `statsStart` read when the run began). `multi` means one player per entry, all at once.
`timeLimit` is the whole run's limit (per-bot limit x runs in solo). Reports without `mode` are multi.

`speed` (new in version 4): bots walked this many times the game's WalkSpeed on flat path-found
ground, and at the game's speed for jumps, drops, climbs and straight-line walks. `stallSeconds`
is the configured value; bots divide it (and the 60 s / 30 s give-up time) by `speed`.

