# Setting up accounts, billing and cloud reports

> Launching for free? Follow [launch-steps.md](launch-steps.md) instead. This page is the full version,
> with paid plans and email sign-in.

The site in `site/` uses **Supabase** (sign-in, database) and **Stripe** (subscriptions), hosted on
**Vercel** (root directory `site`). The landing page works without any of this; sign-in, billing and uploads need all of it.
About 30 minutes, once. Use Stripe's test mode first.

## 1. Supabase (accounts and the database)

1. Create a project at supabase.com. Pick a region near your players' developers (US East is fine).
2. **Database:** from `site/`, run `npx supabase login`, `npx supabase link --project-ref <ref>`, then
   `npx supabase db push --remote` (add `--dry-run` first to preview). It applies every file in
   `site/supabase/migrations/`.
3. **Sign-in links:** Authentication > URL Configuration
   - Site URL: your site, e.g. `https://aiplaytester.com` (or `http://localhost:3000` while testing)
   - Redirect URLs: add `https://<your site>/auth/confirm` and `http://localhost:3000/**`
4. **Sign-in buttons, email sending and templates:** steps 3 and 5 of [launch-steps.md](launch-steps.md).
5. **Team invites:** in the **Invite user** template, link to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite`.
6. **Keys:** Project Settings > API Keys. Copy the project URL, the **publishable** key and a
   **secret** key.

## 2. Stripe (subscriptions)

1. Products > Add product: **Pro**, recurring monthly **$12**. Add another: **Studio**, monthly **$29**.
   Copy each price id (`price_...`). Prices shown on the site live in `site/lib/plans.ts`; keep both
   in step.
2. Developers > Webhooks > Add endpoint: `https://<your site>/api/stripe/webhook`, events
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
   `customer.subscription.deleted`. Copy the signing secret (`whsec_...`).
3. Settings > Billing > Customer portal: turn it on, allow cancel, card updates and switching
   between Pro and Studio.
4. Copy the secret key (`sk_test_...` in test mode).

## 3. Environment variables

Set these in Vercel (the project > Settings > Environment Variables) and, for local testing, in
`site/.env.local` (never commit it; `site/.env.example` lists the names).

| Name | From |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | your site's address, no trailing slash |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `SUPABASE_SECRET_KEY` | Supabase secret key (server only: uploads, webhook, invites) |
| `EMAIL_SIGN_IN` | `on` once custom SMTP works; without it, only the Google, Discord and GitHub buttons show |
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | the webhook's signing secret |
| `STRIPE_PRICE_PRO`, `STRIPE_PRICE_STUDIO` | the two price ids |

## 4. Vercel

Steps are in [launch-steps.md](launch-steps.md). When the address changes, update `NEXT_PUBLIC_SITE_URL`, the
Site URL in Supabase and the webhook URL in Stripe, then deploy again.
The address built into the plugin is `UploadSite` in `plugin/src/Config.luau`: change it and run `npm run plugin`.

## Checking it works (test mode)

1. Sign in with your email, open Settings, subscribe to Pro with card `4242 4242 4242 4242`.
2. The plan shows Pro within a few seconds (if not, check Stripe > Webhooks for failed deliveries).
3. Create an upload key and send a report (see `docs/upload-api.md`); it appears under Reports.
4. Create a team space, subscribe it to Studio, invite a second email, sign in as them.

## Local database tests

`npm run test:db` in `site/` runs the migrations and the permission checks against a throwaway local
Postgres (`PGHOST`, `PGPORT`, `PGUSER` point at it). It needs no Supabase account.
