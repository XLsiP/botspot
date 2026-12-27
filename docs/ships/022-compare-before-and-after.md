# Ship 022: Compare reports before and after a fix

Status: in-review

## Goal
A developer picks the tests from before and after a fix, and the site shows what looks fixed, what is still
there and what is new.

## Why
Alex, 2026-12-26: "how can i make this app beter". A report says what is wrong today; this shows whether the
game got better. Bots don't do the same thing twice: on Hollow Suns they got stuck on one character in 2 of 3
tests before a fix and 0 of 3 after, and one "before" test missed it. So one clean test proves nothing, and the
page must never say more than the tests show.

## Done means
- `/w/<space>/compare?game=...` compares tests from before and after, up to 5 a side to start. The developer can move any of
  the game's newest 20 tests between Before, After and Leave out.
- A report page links to it with that report as the first test after the fix. So does a game's report list.
- Every problem shows how many tests on each side had it, and lands in one group:
  - **Looks fixed**: gone, and luck alone would explain it at most 1 time in 20 (3 of 3 before, 0 of 3 after).
  - **Not seen since, could be luck**: gone, but the tests are too few or it came and went before.
  - **Still there**: in at least one test on both sides.
  - **Only after the fix**: new, or missed before.
  - **Can't tell**: one side couldn't check for it.
- A test that couldn't check for a problem (stopped early, all bots crashed, blank screen, list cut short, bots
  never tried it, older plugin) never counts as clean for it.
- Nothing "looks fixed" unless all the tests ran with the same bots and time limit, and the
  same report uploaded twice counts once.
- A giant upload can't slow the page down: past 200 problems a report counts as cut short.
- Lines the page doesn't know are listed, not dropped.
- A death spot is its own problem only if two or more tests had it. Spots only one test had are one problem,
  "Bots died", with the deaths in each test, so deaths that just moved never read as new problems.
- Reads only the printed lines. No plugin, report format, API or database change.
- Site tests, type check and build pass.

## Choices made without Alex (easy to change)
- The site can't know when a fix was made, so the developer says which tests are "after".
- Same thing = same name for places, characters and buttons, same message for errors (numbers ignored, because
  line numbers move when code is edited), and within 16 studs for deaths and stuck spots. When two things share
  a name they count as one, which can hide a fix but never invents one.
- On six real Hollow Suns tests (6 deaths before, 6 after) the first version listed three "new" death spots.
  Bots rarely die on the same spot twice, so one death in one test says nothing about a fix.
- "Only some runs reached" and stat lines are not compared: they change from run to run by chance.

## Checks for Alex (signed in, with two or more reports of one game)
1. Open the newest report, press "Compare with earlier tests": the groups match what you remember fixing.
2. Open "Choose which tests to compare", move one test, press Compare: the counts change.
3. Same on a phone.

## Files in scope
- site/lib/compare.ts, site/test/compare.test.ts
- site/app/w/[ws]/compare/page.tsx, site/app/w/[ws]/page.tsx, site/app/w/[ws]/reports/[id]/page.tsx
- site/app/globals.css, site/DESIGN.md, docs, CLAUDE.md

## Out of scope
- Knowing when a fix was made, charts over many versions, a "Copy for AI" of the comparison, comparing shared links.

## Reviews required
- reviewer: yes
- security-auditor: yes (website)
- roblox-api-checker, playtest-designer, silent-failure-hunter: no (no Luau change)
