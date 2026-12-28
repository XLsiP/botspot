# Ship 026: A real home for your game, before going public

Status: in review

## Goal
Signing in gives a developer one place that says how their game is doing, not just a list of reports, and the
public page looks finished.

## Done means
**Public page**
- Top right: **Log in** and a red **Sign up**, going to `/login` and `/signup`. No Download button up there. Someone
  already signed in sees **Open dashboard** instead.
- Clicking any Download button while signed out opens a small sign-in popup over the page (not a new page). After
  signing in, they land on the Download page. Without JavaScript the same link goes to `/login`.
- A full footer: logo, one sentence, link columns, legal, copyright. Only links that go somewhere real.

**Signed in**
- Sidebar, in this order: **Download**, **Overview**, **Reports**, **Settings**, then the games.
- `/w/<ws>/download`: a Download button and the install steps from the homepage. `/download` leads there.
- `/w/<ws>` is the Overview. `/w/<ws>/reports` is the list that used to be there.
- Overview for a game: its status in one sentence, a few numbers with the change since the last test, how the problems
  moved over the last tests, what to fix next with a copy-for-AI button, what keeps coming back, how each kind of
  player did, and recent tests. With several games, all of them at a glance and one click to switch.
- Overview with no reports: three steps to connect a game, ticked off as they happen.

## Rules
- Every number and sentence traces back to a printed report line. No score, grade or percentage we made up, and a clean
  test never reads as "your game is fine".
- Game text is data: rendered as text only.
- Colors, type and motion per `site/DESIGN.md`. Problems are yellow, never red.
- Works at 320 px wide, by keyboard, and with reduced motion.

## Out of scope
Changing the plugin or the report format, new database tables, social links until the accounts exist.
