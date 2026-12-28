<div align="center">

<a href="https://botspothq.vercel.app"><img src="docs/images/banner.webp" width="100%" alt="BotSpot: bots play your Roblox game like new players and show you where they get stuck. A blue, a yellow and a red bot stand beside a river of lava."></a>

# BotSpot

**Bots play your Roblox game like brand-new players, then tell you where they got stuck, died, gave up or hit an error.**

[![Website](https://img.shields.io/badge/website-botspothq.vercel.app-E6002E)](https://botspothq.vercel.app)
![Status: early version](https://img.shields.io/badge/status-early_version-FFCB3D)
![Roblox Studio plugin](https://img.shields.io/badge/Roblox_Studio-plugin-4A90FF)
![Luau](https://img.shields.io/badge/Luau-plugin_%2B_bots-232529)
![TypeScript](https://img.shields.io/badge/TypeScript-site_%2B_web_runner-232529)

[Install](#install) · [Sample report](#sample-report) · [How it works](#how-it-works) · [Browser games](#browser-games) · [Develop](#develop)

<img src="docs/images/bots-at-the-lava-gap.webp" width="800" alt="Animation: three block-shaped bots at a wide red lava gap. A blue one jumps, falls short and leaves a white cross.">

<br><sub>An illustration of a problem planted in the practice game: a jump nobody can make. Real reports are text.</sub>

</div>

## Why

You know your own game too well to see it like a new player. BotSpot is for solo developers and small studios with
no testers: press one button in Roblox Studio, and bots play the first few minutes and write down what went wrong.

## What it finds

<table>
<tr>
<td width="50%"><img src="site/public/art/scene-lava.webp" alt="Bots at a lava gap that is too wide to jump"><br><b>Where players die or give up</b><br>Deaths and quit points, grouped into spots on the map.</td>
<td width="50%"><img src="site/public/art/scene-shop.webp" alt="Bots walking around a shop to find its door"><br><b>Places nobody reaches, or that are hard to find</b><br>Prompts, NPCs and pickups that take a long detour or never get a visit.</td>
</tr>
<tr>
<td><img src="site/public/art/scene-crate.webp" alt="A bot claiming a daily reward crate that breaks"><br><b>Errors a player would trigger</b><br>Script errors from the server and the bots, with duplicates merged.</td>
<td><img src="site/public/art/scene-buttons.webp" alt="A shop button hanging off the edge of a screen"><br><b>Buttons players can't use</b><br>Off the edge of the screen, or too small for a thumb.</td>
</tr>
</table>

It also names what a bot was standing against when it got blocked, and what was close by when it died.

Each run plays the game as three kinds of new player:

| Bot | Stands for |
| --- | --- |
| **Goal seeker** | The player who goes for whatever looks important nearby |
| **Explorer** | The player who wanders and tries things in a random order |
| **Impatient** | The player who skips far-off things and quits after 30 seconds with nothing new |

## Sample report

The report prints in Studio's Output window. This is what [`Summary.luau`](plugin/src/Summary.luau) prints for the
hand-written test report in [`tests/PracticeRun.spec.luau`](tests/PracticeRun.spec.luau), which is shaped like a
four-bot run of the practice game (some lines left out):

```text
[BotSpot] 4 bots, 125 s (limit 180 s), ended: all_bots_done
  Game: PlaytesterTestGame
  Never reached by any bot: Bonus Chest @ 0,89
  Hard to find (walk much longer than a straight line): Shop @ 35,-33 (1.5x, 4 bots)
  Death spots (x, z): near (8, 72) x4
  Gave up spots (x, z): near (8, 72) x1
  1 unique error:
    ServerScriptService.Game:190: attempt to index nil with 'Gems' (x2)
  UI: Hud.ShopButton is partly off screen on a 1280x720 screen
  UI: Hud.HelpButton is small to tap (20x20 px) on a 1280x720 screen
  Not tested: fighting, buying, and anything behind a button or menu. Bots only walk, jump and use prompts.
```

If you choose to upload a report, the website turns those lines into a numbered list of what to fix, gives you a
version to paste into an AI, and compares tests from before and after a fix.

<table>
<tr>
<td width="50%"><img src="docs/images/report-page.webp" alt="A report page titled Hollow Suns: 2 things to fix first, a Copy for AI button, and three things nobody reached"><br><b>A numbered list of what to fix</b><br>With a short version to paste into the AI you build with.</td>
<td width="50%"><img src="docs/images/before-after.webp" alt="A page titled Before and after your fix: 2 problems look fixed, with dots showing which tests hit each problem"><br><b>Did the fix work?</b><br>Compares tests from before and after, and says when it could be luck.</td>
</tr>
</table>

<sub>Screenshots from development, with test data.</sub>

## Install

You need [Roblox Studio](https://create.roblox.com/) on a Mac or Windows PC, and a game you own or may edit.

1. Get `BotSpot.rbxm` from **[botspothq.vercel.app](https://botspothq.vercel.app)**. The Download button asks for a
   free account. The same file is in this repo at [`site/public/BotSpot.rbxm`](site/public/BotSpot.rbxm).
2. Put it in Studio's plugins folder:
   - **Mac:** `~/Documents/Roblox/Plugins`
   - **Windows:** `%LOCALAPPDATA%\Roblox\Plugins`
3. Restart Studio, open your game, and click **Plugins > Run bots**. If Studio asks to let BotSpot change scripts,
   allow it: that is how the bots get in.
4. Read the report in **Window > Output**. By default a run takes at most 4.5 minutes of play.

<a href="https://botspothq.vercel.app"><img src="docs/images/homepage.webp" width="800" alt="The BotSpot homepage: Find out where new players get stuck, before they do."></a>

## How it works

```mermaid
flowchart TB
    subgraph studio["Roblox Studio, on your computer"]
        plugin["BotSpot plugin<br/>(Run bots)"]
        subgraph test["Studio test of your place"]
            server["BotServer<br/>validates and records events"]
            bot["BotClient<br/>walks, jumps, holds prompts"]
        end
        output["Plain-English report<br/>in Output"]
        saved["Raw JSON report<br/>saved in your place"]
    end
    subgraph terminal["Your terminal"]
        web["Browser-game runner<br/>(Playwright)"]
    end
    subgraph cloud["Website, optional"]
        api["Upload API"]
        db[("Supabase")]
        pages["Readable report, AI brief,<br/>before and after"]
    end
    plugin -->|"inserts, then always removes"| test
    bot -->|"what happened"| server
    server -->|"one report"| plugin
    plugin --> output
    plugin --> saved
    saved -.->|"only if you click Upload report"| api
    web -.->|"only with --upload"| api
    api --> db --> pages
```

The plugin copies two scripts into your place, starts a test with Roblox's `StudioTestService`, collects one report,
and takes the scripts out again. The Roblox plugin and the browser runner write the
[same report format](docs/report-format.md), and shared test cases keep their wording the same.

## Safety rules

- **Studio only.** Bots run inside a Studio test of your own place. Never on live servers, never with fake accounts.
- **It cleans up.** The bot scripts are removed after every run, even one that fails, and again when the plugin loads in
  case Studio closed mid-run. The one thing kept is your saved reports, in `ServerStorage > PlaytesterReports`.
  You can delete that folder.
- **No exploit APIs.** Bots walk, jump and hold prompts. They don't use `VirtualInputManager`, `firesignal`,
  `fireproximityprompt` or anything like them.
- **No made-up findings.** Every line in a report comes from something recorded in the run.
- **Your data stays with you.** Nothing is uploaded unless you click Upload report or pass `--upload`.

## Browser games

[`web/`](web/) runs the same three kinds of player on browser games (Phaser, Three.js, plain canvas, HTML5 exports)
using real mouse and keyboard input. It needs Node 22.18 or newer.

```bash
cd web
npm install
npx playwright install chromium
npm run practice                      # the practice game, about 3 minutes
node src/cli.ts path/to/your/build    # your own game: a folder with index.html, or a localhost URL
```

<img src="docs/images/web-practice-game.webp" width="640" alt="Star Hop, the browser practice game: a blue player falling into a pit of lava, with a Shop button cut off by the right edge.">

Part of the output from a real run on that practice game, on December 28, 2026:

```text
[BotSpot] 1 bot, 3 runs (one window), 170 s (limit 180 s), ended: all_bots_done
  Run 1 (goal_seeker): gave_up at 57 s, 12 deaths, 6 screens explored, reached 2 targets
  Run 2 (explorer): time_limit at 61 s, 3 deaths, 7 screens explored, reached 2 targets
  Run 3 (impatient): gave_up at 49 s, 13 deaths, 7 screens explored, reached 2 targets
  Never reached by any bot: Star
  Death spots: "pit" x28
  1 unique error:
    TypeError: Cannot read properties of undefined (reading 'gems') (x41)
  Broken files: 1
    404 /sfx/jump.mp3 (x4)
  UI: Shop is partly off screen on a 1280x720 screen
  Arrow keys did nothing (WASD worked). Many players try the arrow keys first.
```

Options and the one-line hooks for deaths and goals are in [`web/README.md`](web/README.md).

## Tech stack

| Part | Built with |
| --- | --- |
| Plugin and bots | Luau, `StudioTestService`, Rojo |
| Luau checks | Lune (unit tests), StyLua, Selene, luau-lsp, all pinned with Rokit |
| Browser runner | TypeScript run directly by Node, Playwright |
| Website | Next.js 16, React 19, TypeScript, on Vercel |
| Accounts and reports | Supabase (sign-in, Postgres with row-level security) |
| Billing | Stripe code is in place; paid plans are not on sale yet |

## Repo layout

```text
plugin/      the Studio plugin; src/Payload/ holds the two bot scripts
testgame/    a Roblox practice game with problems planted on purpose
tests/       Luau unit tests, plus report cases shared with the browser runner
web/         the browser-game runner and its practice game
site/        the website: pages, upload API, database migrations
docs/        report format, upload API, decisions, one spec per feature
```

The project started as "AI Playtester", so some internal names still say that.

## Develop

**Plugin.** Install [Rokit](https://github.com/rojo-rbx/rokit), then from the repo root:

```bash
rokit install                                          # the pinned tools
rojo build plugin.project.json --plugin BotSpot.rbxm   # build the plugin into Studio
rojo build testgame.project.json -o testgame.rbxl      # build the practice game
lune run tests/run                                     # unit tests
stylua --check plugin testgame tests                   # formatting
selene plugin testgame                                 # lint
```

Restart Studio, open `testgame.rbxl` and click **Run bots**. The report should list the planted problems. Bot count,
time limit and personas are in [`plugin/src/Config.luau`](plugin/src/Config.luau).

**Website.** The homepage runs without any keys. Accounts and uploads need Supabase: see
[`docs/cloud-setup.md`](docs/cloud-setup.md).

```bash
cd site
npm install
npm run dev            # http://localhost:3000
npm test               # unit tests
npm run typecheck
npm run build
npm run test:db        # database permission checks, needs a local Postgres
npm run mock-upload    # a stand-in upload API, no accounts needed
npm run plugin         # rebuild the downloadable plugin after changing plugin/
```

**Browser runner.** From `web/`: `npm test` and `npm run typecheck`.

Why things are the way they are: [`docs/decisions.md`](docs/decisions.md).

## Status and known limits

BotSpot is an early version, and everything it does today is free.

- Bots can miss problems. A clean report doesn't mean a perfect game.
- Roblox bots can't press on-screen buttons, fight or buy things. They measure buttons instead.
- Two runs of the same game differ, so one run is a sample, not proof.
- Bots report what they saw ("close by when it died"), not a proven cause.
- In browser games, bots only know about deaths and goals if the game reports them with a one-line hook.
- Unit tests can't run Roblox Studio, so bot behavior is checked by hand in the practice game.

## Contact

Questions, bugs or ideas: [botspothq@gmail.com](mailto:botspothq@gmail.com)

BotSpot is not made by or affiliated with Roblox.
