# Ship 025: More ways to sign in

Status: built, waiting for the Supabase setup (docs/launch-steps.md, steps 3 and 5)

## Goal
People sign in or make an account the way they like, not only with Discord.

## Done means
- `/login`: email, password, "Forgot password?", and Google, Discord and GitHub buttons.
- `/signup`: email, then a link that leads to choosing a password, and the same buttons.
- `/forgot` never says whether an email has an account.
- A button shows only when its provider is on in Supabase. Email and password show only when `EMAIL_SIGN_IN=on`.
- Changing a password signs out every other browser.
- Same look as the rest of the site.

## Out of scope
Apple (paid membership). Changing a password from Settings; "Forgot password?" does it.

## Checks for Alex (need real accounts)
- [ ] Google, Discord and GitHub each land on Reports.
- [ ] Create account: the email arrives, its link opens "Choose a password", and that password signs in.
- [ ] Forgot password: the email arrives and the new password works.
