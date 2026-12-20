# Ship 015: Accounts, subscriptions and cloud reports

Status: in-progress

## Goal
People can make an account on the site, subscribe (Free, Pro $12/mo, Studio $29/mo for a team of
up to 5), upload reports with a key, and read every past report of every game in their account.

## Done means
- Sign in with an emailed link; every new account gets a personal space; Studio spaces can invite
  up to 5 people, who join when they sign in.
- Pricing on the landing page; Settings starts Stripe Checkout and opens Stripe's billing portal.
  Only the Stripe webhook changes a plan.
- `POST /api/reports` with an upload key stores a report (Pro/Studio only) as described in
  `docs/upload-api.md`. The site shows the uploader's own summary lines, as text.
- Reports page lists uploads newest first, filters by game, and each report shows earlier runs of
  the same game, a raw JSON download and delete.
- Database rules: people see only spaces they belong to; clients can't change plans, insert
  reports or read key hashes' sources. `npm run test:db` passes (16 checks).
- `npm test`, `tsc` and `npm run build` pass in `site/`.

## Playtest checks
No Studio steps. Alex, after following `docs/cloud-setup.md` in Stripe test mode:
- Sign in, subscribe to Pro with 4242 4242 4242 4242 -> Settings shows Pro.
- Create a key, upload with curl (example in `docs/upload-api.md`) -> report appears, history works.
- Create a team space, subscribe to Studio, invite a second email -> they see the team's reports.

## Files in scope
- site/** (except the landing page's design)
- docs/cloud-setup.md, docs/upload-api.md, docs/decisions.md, docs/ships/015-*.md, CLAUDE.md, README.md

## Out of scope
- The Studio plugin's upload button and the web runner's `--upload` flag (next ships)
- Usage limits on bot runs (runs are local and free)

## Reviews required
- reviewer (always)
- security-auditor: yes (auth, payments, uploads, RLS)
- silent-failure-hunter: yes (webhook)

## Open questions
- Real prices and whether Pro should have a free trial (Stripe supports it with one setting).
- Email sender (custom SMTP) and the domain.
