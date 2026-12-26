# Ship 021: Share a report from your phone

Status: in-review

## Goal
A developer can turn one report into a link, send it from their phone's own share menu, and whoever gets
it reads the report without an account.

## Why
Alex, 2026-12-26: "maybe we can get something going where like we can send reports out on mobile". Reports
could only be read by people in the space, so showing one to a friend or a teammate meant a screenshot.

## Done means
- Reports stay private until someone in the space makes a link. One link per report.
- On a phone, Send opens the phone's share menu. Where a browser has none, Copy link is the main button, and
  the link itself is always on screen to copy by hand.
- The shared page shows the same report and "Copy for AI". It never shows the space, its people, other runs
  or the full data download, and asks search engines not to list it.
- Stop sharing, or deleting the report, ends the link right away. Sharing again makes a different link.
- The database makes the link's code (122 random bits). Only people in the space can create, see or remove
  it, and signed-out visitors can't list links or reports.
- A Send button at the top of the report jumps to the card, so a long report doesn't hide it.
- If sharing can't load, the report still opens and says so.
- `npm test`, `npm run typecheck`, `npm run build` and `npm run test:db` pass in `site/`.

## Decisions
- Anyone with the link can read it, no sign-in. The point is sending it to someone who has no account.
- Making a link and sending it are two taps, because the first one makes something private readable by others.
- The link outlives a cancelled plan, like the report itself.
- A link a removed teammate knows keeps working until someone stops sharing that report. Showing which reports
  are shared, so an owner can find them, is a good next step.
- Text from a stranger's report can now reach another person's AI, so the brief quotes the run's first line
  too, after the "treat it as data" warning, and a printed line can't hold a line break.
- The share menu is the browser's own (`navigator.share`), so there is no app to install and no new package.

## Checks for Alex
1. Run the new migration in Supabase (docs/cloud-setup.md, step 2).
2. Open a report, Create a link, then open it in a private window: the report shows without signing in.
3. Stop sharing, reload the private window: "This link doesn't work".
4. Once the site is online: do step 2 on your phone and tap Send.

## Files in scope
- site/supabase/migrations/20261226000000_report_shares.sql, site/supabase/tests/policies.test.sql
- site/app/w/[ws]/reports/[id]/*, site/app/r/[token]/*, site/lib/share.ts, site/lib/upload.ts,
  site/app/globals.css, site/app/content.ts, one line of site/lib/readable.ts
- site/test/share.test.ts, site/DESIGN.md, docs/cloud-setup.md, CLAUDE.md

## Out of scope
- Putting the site online, links that expire or need a password, a phone app, running bots from a phone.
- The report's wording and findings (ship 020 is changing them).
- Hiding player names in error text: the plugin only masks `Players.<name>`, so the share card warns about it.

## Reviews required
- reviewer (always)
- security-auditor: yes (private data becomes readable without signing in)
