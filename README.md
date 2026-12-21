# AI Playtester

Bots play your Roblox game like brand-new players and show where they get stuck, die, or hit errors.

## Setup (once)

1. Install [Roblox Studio](https://create.roblox.com/) and sign in.
2. Install [Rokit](https://github.com/rojo-rbx/rokit) (the toolchain manager), then in this folder run:
   ```bash
   rokit install
   ```
   That installs the pinned Rojo, StyLua, Selene and luau-lsp from `rokit.toml`.
3. In VS Code, install the **Rojo** and **Luau Language Server** extensions.

## Try it

```bash
rojo build plugin.project.json --plugin AIPlaytester.rbxm   # installs the plugin into Studio
rojo build testgame.project.json -o testgame.rbxl           # builds the practice game
```

1. Open `testgame.rbxl` in Studio (restart Studio first if it was open, so it loads the plugin).
2. Open **View > Output**.
3. Plugins tab > **AI Playtester** > **Run bots**. Four test windows open and the bots play for up to 3 minutes.
4. Read the summary in Output. The full JSON report is in `ServerStorage > PlaytesterReports`.

The practice game has traps on purpose (a jump that's too far, a buggy chest, a Shop button off screen, a tiny
help button). The report should find all of them. See `docs/ships/001-first-bot-run.md` for the full checklist.

## Browser games

There's a version for browser games too (Phaser, Three.js, Godot/Unity web exports...). See
[`web/README.md`](web/README.md).

## Settings

Edit `plugin/src/Config.luau` (bot count, time limit, stall time, personas), then rebuild the plugin.

## How it works

The plugin copies two scripts into your place, starts a Studio multiplayer test with
`StudioTestService`, collects what the bots did, and removes the scripts again. Nothing runs on live
servers. Details in `CLAUDE.md` and `docs/decisions.md`.

## Website

The landing page lives in `site/` (Next.js). `cd site && npm install && npm run dev`, then open
http://localhost:3000. After changing the plugin, run `npm run plugin` there so the Download button
serves the new build.

Accounts, subscriptions and cloud reports need Supabase and Stripe: see `docs/cloud-setup.md`.
Without them the landing page still works and sign-in says it isn't set up.

To try the plugin's **Upload report** button and the web runner's `--upload` without any accounts,
run `cd site && npm run mock-upload` (see `docs/local-testing.md`).
