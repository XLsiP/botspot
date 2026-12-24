# Ship 019: Readable reports for people and their AI

Status: in-review

## Goal
An uploaded report has two versions in the BotSpot account: one a person can read, one to give an AI.

## Why
Alex, 2026-12-24: "i want it to be readable", in the cloud, with a second version "to send to ai". The
report page only showed the raw Output lines. Design: "Reports for people and their AI" (steps 2 and 5).

## Done means
- The report page opens with one sentence, then numbered findings in plain English, worst first.
- "Copy for AI" copies a short brief with the same numbers, what the bots saw and when it counts as fixed.
- Every finding comes from a printed line. Unknown lines are passed on. Shortened lists say so.
- Text from the game is quoted in the brief and marked as data.
- The reports list shows the one-sentence verdict.
- Works for reports already uploaded, Roblox and web. No plugin, API or database change.

## Checks for Alex (signed in)
1. Open a report: findings are readable, and the numbers match the AI version.
2. Copy for AI, paste somewhere: the whole brief is there.
3. Download full data still works.

## Files in scope
- site/lib/readable.ts, site/app/w/[ws]/reports/[id]/*, site/app/w/[ws]/page.tsx, site/app/globals.css
- site/test/lib.test.ts, docs, CLAUDE.md

## Out of scope
- Uploading by itself after every run, comparing with the last run, error stacks.
