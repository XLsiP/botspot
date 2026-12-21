# Testing uploads on your own computer

Three ways to try the Studio plugin's **Upload report** button and the web runner's `--upload`,
from least to most setup. None of them needs Stripe or Vercel.

## 1. Mock server (no accounts at all)

```bash
cd site && npm run mock-upload
```

A stand-in for the upload API on `http://localhost:3000`. It checks every upload with the same code
as the real site (`site/lib/upload.ts`), accepts any key shaped like `apt_` + 43 characters, and
shows what it got at http://localhost:3000/w/local. Reports are kept in `site/.mock-reports/`
(gitignored; delete the folder to start over).

- Make a key that looks real: `node -e "console.log('apt_'+require('crypto').randomBytes(32).toString('base64url'))"`
- `MOCK_PLAN=free npm run mock-upload` answers like a Free account (402), to see that message.
- It can't run at the same time as `npm run dev` on port 3000. `PORT=3001 npm run mock-upload`
  works too; then type `http://localhost:3001` as the site.

## 2. Real site on localhost with a free Supabase project

This is the real thing: sign in, keys from Settings, the reports list and report pages.

1. Follow sections 1 and 3 of `docs/cloud-setup.md` (Supabase only; leave the Stripe lines empty).
2. `cd site && npm run dev`, open http://localhost:3000/login and sign in with the emailed link.
3. Uploads need Pro. Without Stripe, set it by hand in Supabase's SQL Editor:
   ```sql
   update public.workspaces set plan = 'pro', subscription_status = 'active';
   ```
   (Every space in that project becomes Pro. Only do this in a test project.)
4. Settings > Upload keys > Create key. Use it in Studio or with `--upload`.

The Settings page's plan buttons need Stripe, so they won't work yet. Everything else does.

## 3. Local Supabase (Docker)

If you'd rather not use a cloud project: install Docker Desktop and the Supabase CLI, then from
`site/` run `supabase init` (once) and `supabase start`. It prints a local URL and keys for
`site/.env.local`, and sign-in emails show up in its Inbucket page (http://localhost:54324). Apply
the migration with `supabase db reset`. Then continue from step 2 above.

## Uploading

**Studio:** run bots, then Plugins > AI Playtester > **Upload report**. Site
`http://localhost:3000`, paste the key, **Upload last report**. The first time, Studio asks whether
the plugin may talk to `localhost`: allow it. Output shows `[AI Playtester] Uploaded: <link>`.

**Terminal:**

```bash
cd web
PLAYTESTER_KEY=apt_... node src/cli.ts practice-game --upload
```

Add `--site http://localhost:3001` (or set `PLAYTESTER_SITE`) for another address, and
`--game "My Game"` to name the history.
