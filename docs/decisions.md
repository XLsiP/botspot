# Decisions

Newest first. One entry per decision: what, why, what we gave up.

## 2026-12-27: The site asks each request for its own address (ship 029)
After the move to Vercel, signing in with Google ended on the homepage, signed out, with no error. Sign-in sent
Supabase the address in `NEXT_PUBLIC_SITE_URL`, and Supabase falls back to the homepage for an address it doesn't
know. Now links use the address the visitor is on, and a sign-in that still lands on the homepage is finished from
there. Supabase's list of allowed addresses keeps a made-up address from receiving anyone's sign-in.

## 2026-12-27: The site moves to Vercel's free plan (ship 028)
Netlify's 300 free credits ran out on launch night, which paused publishing. Alex picked Vercel's free plan over $9 a
month for Netlify, $5 for Cloudflare or a free host that sleeps. It has no charge per deploy. Its terms allow only
personal or non-commercial use, and it can remove a free site without notice. Alex was told that, and chose it anyway
while everything on BotSpot is free. Gave up: certainty that the site stays up, and the old address. `netlify.toml` stays as
a way back, and a paid plan comes before the first charge.

## 2026-12-28: The setup prompt carries a real upload key (ship 027)
Alex wants setup to work from one pasted prompt, like Supabase's, with the person's own key in it. Supabase leaves
secrets out of its prompt. We put ours in because the key can only add reports to one space: it can't read, change or
delete anything, and Settings can revoke it. The AI downloads a copy of the plugin with the key inside, since a plugin's
settings can't be written from outside Studio. The prompt leaves out the space's name, which a teammate could have
written to steer someone's AI. Each visit to the page makes a new key, because only a hash of each key is stored. Gave
up: keeping the key away from the AI company whose app it's pasted into.

## 2026-12-28: The Overview is the home page, and Download asks for an account (ship 026)
Signing in used to land on a list of reports. Now it lands on one page that says how a game is doing: what to fix
next, what keeps coming back and how it moved over the last tests. Every number comes from printed report lines, so
there is no score or grade: we would have to make one up. Download opens a small sign-in popup, because Alex wants
people to have an account before they start. It is a nudge, not a lock: the plugin file itself stays public, since
the Creator Store will hand it out without an account anyway. Gave up: people who would have tried it but won't sign up.

## 2026-12-27: Four ways to sign in, all free (ship 025)
Alex wants email and password, Google, Discord and GitHub, on separate Sign in and Create account pages. Apple was
dropped because it needs a paid developer membership. Create account asks for an email only, and the emailed link leads
to choosing a password: nobody can put a password on an address they don't own, which matters because Supabase joins
accounts that share an email. The emails go through a free Gmail account until there is a domain. Problems travel in the
address as codes, not text, so a crafted link can't put words on the sign-in page. Gave up: signing up without opening
an email, and volume (about 500 emails a day).

## 2026-12-27: Launch free: Netlify, Discord sign-in, Stripe later (ship 023)
Alex wants the launch as free as possible, without Vercel (its free plan is for non-commercial use only).
Cloudflare's free Workers stop a request at 10 ms of CPU: a test build used about 20 to 45 ms on signed-in
pages, so they would fail. Netlify's free plan runs Next.js as it is and allows commercial sites, but
pauses the site when its 300 monthly credits run out (15 per deploy, 20 per GB). Supabase's built-in
email only reaches the project's own team, so people sign in with Discord until there is a domain to send
email from. Until `STRIPE_SECRET_KEY` is set, Free includes uploads, capped at 30 reports so the 500 MB
database lasts. Gave up for now: income, team spaces, email sign-in, and headroom for a big traffic spike.

## 2026-12-26: The report says what was seen, close enough to fix it (ship 020)
A blind test asked whether the report makes a game better: an AI fixed a copy of Hollow Suns from the
report alone, and nothing improved. The bot had stood against an NPC for 27 seconds, but the report rounded
that to a 16-stud square and the AI moved a job board instead. Now the report names the exact place, what
was in front of the bot, where it was going, and what was around it when it died. It says "close by" and
"in the air", never "killed by", because a bot can't know. Things no bot set off for moved out of "Never
reached" into a line of their own: a hidden chest had ranked as the top problem. Gave up: a shorter report,
and naming causes.

## 2026-12-24: One report, two readers (ship 019)
Alex wants a report a person can read and one to hand to an AI, both in the BotSpot account. The site
builds both from the lines a run printed, so it works for reports already uploaded, for Roblox and web,
with no new plugin, format or database change. Both versions share finding numbers. The AI brief quotes
all game text and calls it data, because it is pasted into a tool that follows instructions. Gave up for
now: facts the printed lines don't hold (error stacks, what happened just before), and comparing runs.

## 2026-12-24: Far-off places are a fact, not a failure (ship 018)
On a game with five worlds, 118 targets nobody could walk to yet were listed as missed. Targets over 500
studs from spawn with no walking path now get their own line, which doesn't count as a problem but never
hides them: a broken bridge looks the same as a locked world, and only the developer can tell. Four or
more characters with one name print as one entry, because enemies walk and respawn. Gave up: which single
enemy in a crowd was missed (still in the raw report).

## 2026-12-24: Sign-in is one centered column, no side picture
Alex was tired of the bots-on-blocks picture and suggested Meta Muse's page over Replit's. The bot
peeks in from the edges of the screen, then settles in the middle of the headline, like Muse's
character, for ten slow seconds, vanishes and starts over. A first version walked along the
email field as you typed; Alex found that constant movement annoying. The email you typed also stays put after an
error (it used to be cleared). Gave up: the half-page of art.

## 2026-12-24: The bot is the animation, and the page never snaps
Alex wanted a playful logo and top bar (ElevenLabs retypes its logo) and lively install steps, without so
much motion that people can't reach what they came for. So the bot does the moving: it hops across the
letters of its own name on scroll, does tricks on click, and acts out each install step (on scroll, and again on hover or tap). It's plain
CSS and the browser's own animation API, no new package. Testing also showed that the scenes' scroll
snapping could hold a mouse wheel on the first scene, so snapping is gone. Gave up: scenes lining up with
the screen by themselves.

## 2026-12-24: Install is three solid color tiles with drawn Studio pictures
Alex skipped the four gray columns twice. Restart and Run bots are now one step, and each tile draws what
Studio shows (tab order from Alex's own Studio, button names from the plugin's code). "View > Output" became
"Window > Output", because Studio moved it (create.roblox.com/docs/studio/output). Drawn in HTML, not
screenshots, so it stays sharp and reads on phones. Gave up: it needs updating if Studio's tabs change.

## 2026-12-24: The homepage problems are full-screen animations
Alex asked for spacex.com's style: a new full-screen video for each thing as you scroll. The four scenes are
three.js animations rendered to small H.264 files (under 1 MB each) instead of live 3D, so phones only
decode video and the site needs no new package. The scene sources are in the project files, not the repo.
Gave up: seeing all four problems at once.

## 2026-12-24: Red, blue and yellow
Alex turned down the soft blue, sand and cream set below and asked for plain red, blue and yellow with the
best shades. The bots and the plans are each blue, yellow and red, and yellow marks problems so the red
never means an error. This drops the rule that the main color belongs to no bot or plan.

## 2026-12-24: Red plus three soft colors, shared by bots and plans
Alex found separate colors for bots, plans and problems too colorful and hard on the eyes, and asked for
only three more colors that suit the red. Dusty blue, sand and cream now cover both the bots and the
plans, and sand also marks problems. The 3D art uses the same set over grays. This replaces the earlier
rule that bots and plans never share a color; the main color still belongs to neither. Gave up: telling a
plan from a bot by color alone, so each always has its name beside it.

## 2026-12-24: The main color is red, and red never means "error"
Alex picked a YouTube-style red (#FF0033) for the logo and theme. A bug-finding tool also has errors to
show, so red is kept to the logo and main buttons, and problems are orange. Buttons use a slightly deeper
red so white text is readable. The Studio plan moved from pastel red to cream so it can't be mistaken for
the main color; the three bots keep blue, yellow and pink. Gave up: yellow as the brand color.

## 2026-12-24: The homepage shows problems as 3D pictures, not the raw report
Alex found the Output text and flat map ugly. Each picture is one problem from the practice game with the
same bots as the rest of the site, and the exact report lines sit under it, so nothing is claimed that
`Summary.luau` doesn't print. The page says the pictures are drawn and your own report is text. Gave up:
showing the whole report on the homepage.

## 2026-12-24: The main color, the bots and the plans never share a color
Plan cards used the bots' colors, which could read as "a different bot per plan". Alex picked mint,
violet and pastel red for Free, Pro and Studio (Studio is cream since the entry above), with the rule
that the main color belongs to no bot or plan.

## 2026-12-24: The plugin and web runner say BotSpot too
Alex saw "AI Playtester" in the upload steps and didn't want it. Everything users read is renamed:
toolbar, Output lines, web runner messages, and the download (`BotSpot.rbxm`). Internal names stay so
nothing saved breaks: the repo, `PlaytesterReports`, `__Playtester*`, the `AIPlaytesterUpload` panel id,
saved settings, `PLAYTESTER_KEY` and `apt_` keys. Reports uploaded earlier keep their old first line,
because the site shows lines as sent. Gave up: a silent upgrade. Studio treats the new file name as a
second plugin, so an old `AIPlaytester.rbxm` has to be deleted by hand.

## 2026-12-24: The site is BotSpot, dark, with one color per bot
Alex picked the name BotSpot and asked for one theme across pricing (like Spotify), sign-in (like
Replit), and the app (like Linear). The logo is a capital B on its side, which reads as a bot's
head with two eyes. Yellow was the brand (now red); sky, yellow and pink belong to the three bots (and,
until the entries above, the three plans); lava orange still means findings only. There is no "Continue
with Google" button because Google sign-in isn't set up in Supabase. Gave up: the sky-blue hero
and Bricolage Grotesque.

## 2026-12-21: Database access is granted explicitly in a migration
New Supabase projects no longer give the API roles access to new tables, so
`grant_api_access.sql` grants signed-in users and the server only what the app uses, and signed-out
visitors nothing. The local test database now starts with no default grants, so a missing grant
fails the tests. Auth URLs live in `site/supabase/config.toml`, which lists only what we set. Gave up:
new tables working without a grant; every new table needs one in its migration.

## 2026-12-21: One report shape (version 5) for every platform, checked by shared cases
Roblox v4 and web v1 meant the same things under different keys and wording. Version 5 is one core
(bots, targets, errors with `kind`, `ui` as a list, shared event kinds) plus a few platform-only
keys, and both summaries print the shared findings with the same words. The plugin runs Luau in
Studio and the runner runs TypeScript, so one literal module can't serve both; instead
`tests/shared/summary-cases.json` runs through both summaries in both test suites. Shared wording
follows the Roblox lines Alex already reads in Studio. `Summary.luau` still reads v3/v4, because
saved reports get re-summarized for upload. Gave up: the web summary's old wording for deaths,
goals and stalls.

## 2026-12-21: The plugin uploads the newest saved report, and rebuilds its lines from it
"Upload report" reads the newest `Report_*` in `ServerStorage.PlaytesterReports` and runs
`Summary.build` on it again, instead of keeping the last run in memory. Uploading still works after
Studio restarts, and the lines match what Output printed because `Summary.build` is pure. The raw
JSON is sent byte for byte (not decoded and re-encoded), so empty objects don't turn into arrays.
The key lives in plugin settings, not the place, so it never ends up in a shared .rbxl. Gave up:
choosing an older report to upload (only the newest, for now). `RequestAsync` takes no timeout, so
the upload relies on the engine's own HTTP timeout (the one exception to "every yield has a
timeout"); the button shows "Uploading..." until it returns or raises. Plain `http://` is allowed
only for localhost, because the key travels in a header.

## 2026-12-21: A mock upload server instead of requiring accounts to test
`npm run mock-upload` in `site/` stands in for the upload API with the real `parseUpload`, so the
plugin and runner can be tried with no Supabase, Stripe or deploy. Gave up: it doesn't check keys
or plans (any well-formed key works), so key and plan rules are only tested against the real site.

## 2026-12-20: One product, a thin adapter per platform, shared brain and report
Alex asked whether Roblox and indie games could be one tool. The parts that touch the game can't be
shared (a Studio plugin in Luau vs. a browser driven by Playwright), but everything after that can:
personas, "progress/stall/gave up", the report and the summary. So each platform gets a small
adapter and the rest becomes one core. Gave up: a single install for both, for now.

## 2026-12-20: The indie version starts with browser games
Most vibe-coded games run in a browser, and Godot, Unity and GameMaker export to HTML5, so one
Playwright adapter reaches all of them. Desktop builds would need OS-level input and window
capture (later ship). Gave up: native .exe/.app games for now.

## 2026-12-20: Web bots see the screen, not the game's code
With no engine to read, a web bot judges progress by new screens (32x18 brightness grid, ignoring
cells that move on their own) and learns controls by watching what changes when it holds a key.
An optional one-line hook (`window.playtester?.emit`) adds deaths and goals. Reading game state
from JS objects was rejected: every engine stores it differently, and it's how cheats work.
Gave up: deaths and "never reached" in games without the hook.

## 2026-12-20: Web bots only play local games unless the owner says otherwise
A folder is served on 127.0.0.1; a URL must be localhost unless `--i-own-this-game` is passed. Same
rule as Studio-only on Roblox: bots play the developer's own game, never someone else's live site.
Gave up: zero-friction testing of a deployed itch.io page (one flag).

## 2026-12-20: Accounts on Supabase, billing on Stripe, plans per workspace
Alex chose Free, Pro and Studio. Supabase gives sign-in, Postgres and row-level security in one
service, so the rule "people only see their own reports" lives in the database and is tested
(`npm run test:db`), not just in page code. Stripe Checkout and its billing portal mean the site
never touches card details. A plan belongs to a workspace, not a person: everyone gets a personal
one, and a Studio team is just a workspace with up to 5 members, so reports never move when
someone joins a team. Uploads carry the summary lines the tool already printed, so the site can't
show a finding the developer didn't see. The site stopped being a static export (it needs a
server). Gave up: hosting anywhere static; one vendor fewer (Clerk + Neon was the alternative).

## 2026-12-20: The landing page ships the built plugin file
The site is a Next.js static export in `site/` (Vercel to start). The host has no Rojo, so
`npm run plugin` builds `site/public/AIPlaytester.rbxm` and the file is committed; rebuild it after
any change to `plugin/`. The page's example report is copied from what `Summary.luau` prints for
the practice game, so it can't claim a finding the tool doesn't make. Design rules come from
Anthropic's frontend-design skill, vendored in `.claude/skills/frontend-design/` (Apache 2.0).
Gave up: a download that's always current (Creator Store or release builds can replace this later).

## 2026-12-19: Bots jump with ChangeState, and jump gaps at the edge
`Humanoid.Jump = true` from a LocalScript did nothing in Studio (the default control script resets
it), and the path planner routes down into pits, so bots walked into the lava without ever jumping.
They now jump the way the jump button does and, at a drop, run to the edge and jump. With real
jumps a bot cleared the old 9-stud practice gap, so it is now 18 studs. Gave up: nothing.

## 2026-12-19: Bots travel fast, but jump at the game's speed
Faster walking makes runs shorter, but a faster run-up jumps farther, which would hide gaps that
are too wide. Bots go 2x only on level, path-found steps and use the game's own speed for jumps,
height changes and straight-line walks. Flying or teleporting was rejected: it skips exactly the
places new players get stuck. Gave up: some realism in stall timing (timers scale with speed).

## 2026-12-19: Default runs use one bot in one Play window
Each multiplayer test client is its own Studio window, and Roblox has no hidden or shared-window
option. One player playing each persona in turn (`ExecutePlayModeAsync`) opens nothing extra.
Server-side NPC bots were rejected: game scripts reward real players only, so NPCs would hide
bugs. Gave up: bots bumping into each other, and some speed (personas run one after another).
`Config.Mode = "multi"` keeps the old way.

## 2026-12-19: A bot's quit spot is the last point of its path
The server already records every bot's position once a second until it finishes, so the summary
uses the last point as where it gave up instead of adding a position to the `done` event. No
report format change. Gave up: up to one second of accuracy.

## 2026-12-19: Leaderstat changes are facts, not problems
The summary prints how many bots' Coins (or any leaderstat) moved, but those lines don't cancel
"No problems found". Whether a gain is too slow needs real runs before we pick a threshold.

## 2026-12-18: Detour is measured from the spawn point
Measuring from the bot's previous stop blamed the walk out of the shop hut on the coin picked up
next. From spawn, the number answers a new player's question ("how roundabout is it to get
there from where I start?") and doesn't depend on the order a bot visits things. Gave up:
noticing targets that are only awkward from somewhere other than spawn.

## 2026-12-18: The summary hides errors from Roblox's default scripts, and says so
Legacy chat (`ChatScript`) errors showed up in normal runs and read like the developer's bug.
The summary skips errors from Roblox's default scripts by exact path segment and prints how many
it hid; the raw report keeps them all. Gave up: seeing a real bug inside a developer's fork of
`PlayerModule` in the summary (it's still in the raw report).

## 2026-12-18: "Hard to find" is measured by detour, not by how many bots arrive
Pathfinding bots always find a door, so a hidden entrance never lowers the "reached by" count.
Bots now report how much longer the walking path was than a straight line; 1.3x or more on
average is flagged. Gave up: catching things that are hard to *notice* but easy to walk to.

## 2026-12-18: The plugin does nothing inside playtest windows
Studio loads plugins in the test server and every bot client too. The load-time cleanup was
deleting the bot scripts the moment a test started. The plugin now returns early when
`RunService:IsRunning()`. Gave up: nothing.

## 2026-12-18: "Close enough" counts as reaching a target
NPC bodies and shop counters are solid, so the exact target point can't be stood on or pathed to.
Bots stop within 6 studs and, with no path, try spots 5 studs around the target. Gave up: a bot
standing next to a target behind a thin wall could count it as reached.

## 2026-12-17: Bots run inside Studio tests, not live servers
Uses `StudioTestService:ExecuteMultiplayerTestAsync` (up to 8 simulated players) started from a
plugin. Joining live servers with bot accounts breaks Roblox's terms. Gave up: testing a game
without the developer installing the plugin.

## 2026-12-17: Bot scripts are copied in as source, then removed
The plugin keeps `BotServer` and `BotClient` as ModuleScripts (which never run inside a plugin)
and copies their `Source` into a Script and LocalScript for one test. Simple, and the
developer's place is unchanged after. Gave up: nothing so far.

## 2026-12-17: No GUI clicking, UI is checked by layout
Scripts have no safe way to click a GUI button; the APIs that can are Roblox-internal or exploit
tools. Bots read button position and size instead (off screen, too small to tap). Gave up:
finding "nobody pressed Shop" directly. Revisit if Roblox ships a testing input API.

## 2026-12-17: Angle is "first 5 minutes" for vibe coders, not general QA
Roblox showed its own Playtest Agent at RDC 2026. Ours focuses on a new player's experience and
a report a non-expert understands. Gave up: being the general-purpose testing tool.
