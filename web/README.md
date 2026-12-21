# AI Playtester for browser games

Bots play your browser game like brand-new players and tell you where they got stuck, died, quit,
or hit errors. Works with anything that runs in a browser: Phaser, Three.js, PixiJS, Kaboom, plain
canvas, and Godot, Unity or GameMaker HTML5 exports.

## Setup (once)

Needs Node 22.18 or newer.

```bash
cd web
npm install
npx playwright install chromium   # the hidden browser the bots use
```

## Run it on your game

```bash
node src/cli.ts path/to/your/build      # a folder with index.html (dist/, build/web/, ...)
node src/cli.ts http://localhost:5173   # or your dev server
```

The browser stays hidden, three bots (goal_seeker, explorer, impatient) play one after another,
about a minute each, and the summary prints in the terminal. The full report is saved in
`playtester-reports/`. Nothing is uploaded.

Try it on the practice game first: `npm run practice` (or `npm run practice:watch` to see the
browser). It has 7 traps, and the summary should list every one.

## Get deaths and goals in the report (optional, one line each)

Bots can't know what counts as dying or winning in your game, so tell them:

```js
window.playtester?.emit("goal", { where: "Boss door" });    // at start: things a player should reach
window.playtester?.emit("reached", { where: "Boss door" });
window.playtester?.emit("death", { where: "spike pit" });
window.playtester?.emit("score", { value: 120 });
```

`?.` makes these do nothing for real players.

## Options

`--time 60` seconds per bot, `--stall 15` seconds before "stuck", `--personas goal_seeker,explorer`,
`--headed` to watch, `--seed 2` for different choices. Remote URLs need `--i-own-this-game`: bots
only play games you own.

## Upload to your account (optional)

```bash
PLAYTESTER_KEY=apt_... node src/cli.ts path/to/your/build --upload --game "Space Run"
```

Sends the report to your account's history after the run (Pro or Studio plan). Make a key in the
site's Settings > Upload keys. `--site` (or `PLAYTESTER_SITE`) picks the site; until it's live the
default is `http://localhost:3000`. Without `--upload` nothing leaves your computer. Try it with no
account first: `docs/local-testing.md`.

## Develop

`npm test` (unit tests), `npm run typecheck`. Report format: `docs/report-format.md` (shared with Roblox; "Web section").
