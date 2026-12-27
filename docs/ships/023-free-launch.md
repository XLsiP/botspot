# Ship 023: Launch for free

Status: in-review

## Goal
Alex can put BotSpot online without paying for anything, and a stranger can sign in and upload a report.

## Done means
- `netlify.toml` builds `site/` on Netlify's free plan with no other settings.
- "Continue with Discord" signs people in. Email sign-in shows only when `EMAIL_SIGN_IN=on`.
- With no `STRIPE_SECRET_KEY`: Free includes uploads (at most 30 reports), Pro and Studio say "Coming
  later", and no page has a button that leads to Stripe. With it, plans work as before.
- Creating a share link works on a database with no default function access, like new Supabase projects.
- The homepage says a folder of saved reports stays in the place, and that Studio asks to allow scripts.
- Ships 021 (PR 17) and 022 (PR 19, which holds PR 18) and the unmerged database access migration are
  included, so there is one pull request to merge.

## Playtest checks
The steps in `docs/launch-steps.md`, part 5.

## Out of scope
- The plugin's default site address (needs the real address), privacy and terms pages (need a contact address)
- Stripe, a domain, email sign-in, team spaces

## Reviews required
- reviewer, security-auditor
