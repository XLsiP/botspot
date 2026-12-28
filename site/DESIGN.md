# Site design plan

Per `.claude/skills/frontend-design/SKILL.md`. Change this file first when the look changes, so the
next pass knows what was tried. Tokens live at the top of `app/globals.css`.

## Subject, audience, job
- Subject: BotSpot, bots that play a Roblox game in Studio like a brand-new player and report where they get stuck.
- Audience: solo devs and tiny studios, many of them young and new to Roblox, some "vibe coding" with AI.
- Job: understand it in ten seconds, trust it, download it. Signed in: see how the game is doing, find a report fast.

## References (Alex, 2026-12-24)
Spotify Premium for plan cards, Replit and Meta Muse for sign-in, Linear for the app and the hero.
We take their structure, never their logos, photos or copy.

## The one memorable thing
The bot. The logo is a capital B turned on its side: two bumps make a head, the two holes make eyes
looking off to one side. The same head sits on the bots in the rendered art. Everything else is quiet.

## Color
| Name   | Hex     | Use |
| ---    | ---     | --- |
| Ground | #101113 | page and sidebar |
| Panel  | #18191C | the app's inset work area |
| Raised | #232529 | cards, current item, secondary buttons |
| Brand  | #FF0033 | the main color: the logo and nothing else at full strength |
| Fill   | #E6002E | main buttons and solid tiles, always with white text (4.8:1) |
| Blue   | #4A90FF | explorer bot, Free plan |
| Yellow | #FFCB3D | goal seeker bot, Pro plan, and problems: report lines, errors, destructive links |

Red, blue, yellow and grays, nothing else, including in the 3D art. Red is also the impatient bot and the
Studio plan. (Tried first: a different bright color for every bot, plan and problem, which was too much;
then dusty blue, sand and cream, which Alex said don't suit the red.) Red usually means "error", so in the
interface it never does: step numbers, icons, bullets, notices and focus rings stay white or gray, and
anything wrong is yellow. Dark only.

## Type
- Figtree for everything: round and geometric like the logo, plain at small sizes.
- JetBrains Mono only for report text and commands, because that text is literally console output.
- Scale: 13 / 15 / 17 / 21 / 28 / 40 / 64 px. Marketing pages set 17, the app sets 15.

## Layout
- Landing: left aligned. Headline and buttons, then four full-screen scenes (after spacex.com), one problem
  each: a silent looping animation of the bots, with the title, a sentence and the real report lines over
  the lower left. Scrolling moves on to the next. The page says the scenes are drawn, because reports are text.
  (Tried first: raw Output text beside a flat map, then one picture with four buttons.)
- Scenes: a video loads only when its scene is on screen, phones get their own upright version, every scene
  has a pause button, and reduced motion shows a still picture.
- Install: three solid tiles (red, blue, yellow), a huge number, one short sentence or two and a drawn copy of
  what that step looks like in Studio. The only solid color blocks on the page, because this is the part
  people must not miss. (Tried first: four small gray columns; Alex skipped them twice.) Tab and button names
  must match Studio's.
- Top bar: the page's anchors, then Log in (gray) and Sign up (red). Someone already signed in sees one red Open
  dashboard instead. Download isn't up here: it's in the hero, step 1 and the Free card.
- Download popup: signed out, a Download button opens a 25rem Panel card over the dimmed page (structure after
  Replit's small login popup, Alex's reference). Still bot on top (one hop as it opens), what signing in is for, then
  the same fields and buttons as the sign-in page, one size smaller. "Create account" swaps the fields in place.
  Closes with the X, Escape or a click outside. While the choices load, gray shapes hold their places.
- "Last used" tag: sits on the top edge of the provider button this browser used last, so it moves nothing.
- Footer (homepage, privacy, terms; after Replit's): Panel background, logo and one sentence on the left, link columns
  on the right, then a rule with the copyright and the "not made by Roblox" line. Only links that lead somewhere: no
  social icons or extra pages until they exist. Two columns of links on phones.
- Plan cards: corner tab (only for a real fact), logo, colored name, price, rule, bullets, pill button, small print.
- Sign-in: one centered column on plain dark, after Meta Muse: logo on top, a big headline with the bot in the
  line ("Bots [bot] test your game first"), what this page is for, then the form. Sign in, Create account, Forgot
  password and Choose a password are the same page with different fields; the first two end with a row of Google,
  Discord and GitHub buttons (order and shape after Render, Alex's reference, in our own look). The bot peeks in from the left edge, then the
  bottom right corner, then pops up in its place. For ten slow seconds it leans left, leans right and ducks,
  then it flattens into a red line (a blank to fill in while it's away) and the whole act starts over. It
  looks down at the fields, bobs while the form is sent and shakes its head at an error. The words never move,
  it never goes near the field, and the form works from the first moment. This loop is the one exception to
  "motion only answers the visitor", at Alex's request.
- App: sidebar on the ground color, one inset panel with a slim title bar. In order: Download, Overview, Reports,
  Settings, then the games, each opening its Overview. Download is the one red pill (Alex: first, and a button); on
  its own page it turns gray like any current item, so the page's button is the only red one. Under 900 px the
  sidebar becomes a top bar, and on phones the four links are equal tabs with the icon on top.
- Reports list: when it was, which game, the verdict and the first finding, in that order. Games are pills on top;
  with one picked, its name leaves the rows. (Before: the verdict was in the code typeface, though it isn't printed text.)
- Download page: one sentence, the prompt card, then "Connect yourself": seven raised cards with a big white number,
  lettered actions at 17 px, drawn pictures from `Install.tsx`, and a dark "You should see" line, for Mac or Windows,
  not both. Then folded answers for what goes wrong. (Before: the homepage's tiles, then three short steps for the key,
  which Alex found confusing.)
- Prompt card (after Supabase's "Prompt your agent", Alex's reference): a row of AI app logos in small dark tiles (Alex asked
  for them, and for fewer words), one short sentence, a red Copy prompt and a gray Connect yourself. Also on the Overview
  until the first report. Under 44 rem the parts stack.
- Overview (the page after signing in): one game at a time, most important first. The status is a plain sentence at
  28 px and the only big text. Under it one strip of up to four numbers, each saying in words if it went up or down;
  a strip, not four cards, because they're read together. Then two quiet columns with hairlines instead of boxes:
  how it moved, fix next and the kinds of player on the left; what keeps coming back and recent tests on the right.
  The one red button is Copy for AI.
- Overview chart: a column per test, yellow for "to fix first", gray for "worth a look", dotted for a test that was
  cut short (dotted always means "couldn't check", as on the compare page). Both numbers are printed under each
  column, so nothing depends on color or on the bars.
- Overview words: a clean test says "The bots found no problems this time", never that the game is fine, and is never
  green. No scores or percentages. A section with nothing true to say is left out. More than one game: a row
  of plain tiles on top with name, status and last test; it scrolls sideways on phones.
- Overview before the first report: three steps that tick themselves off, then the same page filled with a made-up game
  in a dashed frame marked "Example", with nothing in it to click.
- Report page: the verdict in one sentence, the AI card, then numbered findings (yellow F1, F2) in two groups,
  "Fix these first" and "Worth a look". The printed lines are folded away at the end. (Before: only the raw
  Output text, which Alex found hard to read.)
- Sending a report: a card after the findings, private until you make a link. Phones get one full-width Send button
  that opens the phone's own share menu; other browsers get Copy link. The shared page is the same report with
  only the logo above it, because its reader may not have an account.
- Settings: each section says what it is on the left and does it in one raised card on the right.
  People and keys are rows, never tables. (First try was one long column of loose forms; Alex disliked it.)
- Compare page: one sentence, then groups from "Looks fixed" to "Can't tell yet". Each problem has two rows of dots,
  one dot per test (yellow = seen, empty = not seen, dotted = couldn't check), with the count in words beside them.
  "Looks fixed" is never green or louder than the rest: it's a likely answer, not a promise.

## Principles
- Every report line on the landing page is copied from what `Summary.luau` prints for the practice game.
- No stats, quotes, trials or sign-in options we don't have. No eyebrow labels, no all-caps.
- Pills are for actions and filters; cards 14 px; inputs 12 px; sidebar items 8 px.
- Motion only answers the visitor (scrolling, pointing, clicking), except the four scenes, and never moves
  or delays words, links or buttons. One thing at a time: install pictures play in turn on scroll, and again on hover or tap. Off
  under prefers-reduced-motion. Alex's limit: fun, but never so much that people can't get to what they want.
- The bot is what moves: it hops on click (three tricks in turn) or when pointed at, and in the top bar it
  knocks its name away on the way down the page and types it back on the way up.
- No scroll snapping. Tried with the scenes; a mouse wheel could get stuck on the first one.

## Tried before
A sky-blue hero with Bricolage Grotesque and a light app (2026-12-20). Replaced at Alex's request.
