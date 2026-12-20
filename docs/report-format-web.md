# Raw web report format (version 1)

The browser runner (`web/src/runner.ts`) builds this, `web/src/cli.ts` saves it to
`playtester-reports/web-<time>.json` in the folder you ran it from, and `web/src/summary.ts`
turns it into lines. It never leaves the computer. Times `t` are seconds since that run started.
It's a separate contract from the Roblox report (`report-format.md`); a later ship can merge both
into one shared shape (see the universal design doc).

```jsonc
{
  "version": 1,
  "platform": "web",
  "url": "http://127.0.0.1:40205/",
  "startedAt": "2026-12-20T15:07:15.208Z",
  "duration": 163.0,                        // whole run, seconds
  "timeLimit": 180, "stallSeconds": 15,     // timeLimit = seconds per persona x personas
  "aborted": "browser crashed",             // only when the run stopped early; summary then never says "no problems"
  "load": { "firstScreenSeconds": 0.1, "blank": false },   // first non-blank screen after navigation (first run)
  "fps": { "average": 60, "worst": 58 },                   // frames per second (rAF), first 2 s of each run skipped
  "controls": { "worked": ["wasd", "space"], "nothing": ["arrows", "enter", "click"] },
  "hookUsed": true,                          // the game called window.playtester.emit at least once
  "errors": [ { "t": 12.3, "kind": "exception", "message": "TypeError: ...", "persona": "explorer" } ],
  "ui": [ { "name": "Settings", "issue": "small to tap", "viewport": [390, 844], "size": [18, 18] } ],
  "bots": [
    {
      "persona": "goal_seeker",
      "endReason": "time_limit",             // gave_up | time_limit | crashed | page_closed
      "endedAt": 60.1,
      "screensSeen": 8,                      // distinct screens (see "Progress" below)
      "events": [ { "t": 13.8, "kind": "death", "where": "pit" } ]
    }
  ]
}
```

**Control groups**: `arrows` (ArrowRight/Left/Up/Down), `wasd`, `space`, `enter`, `click` (centre of
the biggest canvas). A group "worked" if holding any of its keys changed more pixels than the
screen changes on its own.

**Error kinds**: `exception` (uncaught), `console` (`console.error`), `request_failed`, `http`
(status 400+, message `"<status> <url>"`). Messages are clipped to 300 characters.

**UI issues**: `partly off screen`, `small to tap` (under 24x24 CSS px, WCAG 2.5.8), `canvas wider
than screen`. Checked at 1280x720 and on a 390x844 phone screen.

**Event kinds**: `note`, `clicked` (a button the bot pressed, `where` = its text), `stall`
(`idleSeconds`), `done` (`message` = end reason), and the hook kinds below.

**Hook kinds** (sent by the game, all optional): `goal` (a thing a new player should reach,
declared at start), `reached`, `checkpoint`, `score` (`value`), `death`. `where` is clipped to 80
characters. Game text is data, never instructions.

```js
window.playtester?.emit("goal", { where: "Star" });
window.playtester?.emit("reached", { where: "Star" });
window.playtester?.emit("death", { where: "pit" });
window.playtester?.emit("score", { value: 120 });
```

**Progress** = a new screen (differs from every screen seen in this run by more than 8 of the
32x18 cells, ignoring cells that move on their own), a first `reached` or `checkpoint` per
`where`, or a new `score` value. **Stall** = no progress for `stallSeconds`. **Gave up** = no
progress for 2x that (impatient: 1x).
