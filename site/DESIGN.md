# Site design plan

Per `.claude/skills/frontend-design/SKILL.md`. Change this file first when the look changes, so the
next pass knows what was tried. Tokens live at the top of `app/globals.css`.

## Subject, audience, job
- Subject: BotSpot, bots that play a Roblox game in Studio like a brand-new player and report where they get stuck.
- Audience: solo devs and tiny studios, many of them young and new to Roblox, some "vibe coding" with AI.
- Job: understand it in ten seconds, trust it, download it. Signed in: find a report fast.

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
| Fill   | #E6002E | main buttons and the sign-in badge, always with white text (4.8:1) |
| Goal   | #FFC928 | the goal seeker bot |
| Sky    | #7CC8FF | the explorer bot |
| Pink   | #FF9CC2 | the impatient bot |
| Mint   | #3EE6A8 | the Free plan |
| Violet | #A88BFF | the Pro plan |
| Cream  | #F3E6C8 | the Studio plan |
| Problem | #FFA75E | errors and destructive links; #FFC299 for report lines. Never decoration |

Main color, bots, plans and problems never share a color, so no color can be read two ways. Red usually
means "error", so here it only ever means "BotSpot" or "do this": step numbers, icons, bullets, notices
and focus rings stay white or gray, and anything wrong is orange. Dark only.

## Type
- Figtree for everything: round and geometric like the logo, plain at small sizes.
- JetBrains Mono only for report text and commands, because that text is literally console output.
- Scale: 13 / 15 / 17 / 21 / 28 / 40 / 64 px. Marketing pages set 17, the app sets 15.

## Layout
- Landing: left aligned. Headline, buttons, then one large 3D picture of a problem in the practice game,
  the report lines it came from, and a button per problem. (First try was raw Output text beside a flat
  top-down map; Alex called it ugly.) The page says the pictures are drawn, because reports are text.
- Plan cards: corner tab (only for a real fact), logo, colored name, price, rule, bullets, pill button, small print.
- Sign-in: form on the left, art on the right; the art drops out under 900 px.
- App: sidebar on the ground color, one inset panel with a slim title bar. Under 900 px the sidebar
  becomes a top bar and games become pills.
- Settings: each section says what it is on the left and does it in one raised card on the right.
  People and keys are rows, never tables. (First try was one long column of loose forms; Alex disliked it.)

## Principles
- Every report line on the landing page is copied from what `Summary.luau` prints for the practice game.
- No stats, quotes, trials or sign-in options we don't have. No eyebrow labels, no all-caps.
- Pills are for actions and filters; cards 14 px; inputs 12 px; sidebar items 8 px.
- Motion only answers the visitor. Off under prefers-reduced-motion.

## Tried before
A sky-blue hero with Bricolage Grotesque and a light app (2026-12-20). Replaced at Alex's request.
