# Ship 029: Sign-in works on whatever address the site has

Status: in review

## Goal
Signing in works after the site moves, even when the address setting is wrong or old.

## Done means
- Sign-in, emails, share links, the setup prompt and upload answers use the address the visitor is on.
  `NEXT_PUBLIC_SITE_URL` is only a fallback.
- If Supabase sends someone back to the homepage, the sign-in finishes, or the login page says what went wrong.

## Rules
- The address must also be on Supabase's Redirect URLs list, so a made-up one gets nobody's sign-in.

## Out of scope
Any change to the plugin, the providers or the look.

## Playtest checks
- [ ] https://botspothq.vercel.app: Google, Discord and GitHub each end on the Overview
