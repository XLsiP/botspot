# Ship 024: Privacy, terms and the store listing

Status: waiting for the public contact address

## Goal
Strangers can see what BotSpot keeps, the rules, and how to reach us, before they sign in.

## Done means
- `/privacy` and `/terms` exist, linked from the homepage footer and the sign-in page.
- Every privacy line matches what the code does.
- `CONTACT_EMAIL` in `site/app/content.ts` is a real address. **Don't merge while it's a placeholder.**
- `docs/creator-store-listing.md` is ready to paste.
- The plugin and the browser runner send reports to https://botspothq.netlify.app unless told otherwise, and the
  download on the site is rebuilt.

## Out of scope
Deleting an account from Settings (by email for now). A lawyer's review.
