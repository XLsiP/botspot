# Launch BotSpot for free

About 30 minutes. Works on a Mac or in a phone's browser, but a Mac is easier. No card needed.
Never paste a key or secret into a chat: copy it from one page straight to the other.

## 1. Supabase: update the database

1. Open [supabase.com/dashboard](https://supabase.com/dashboard) and your project, then **SQL Editor**.
2. Paste all of `site/supabase/migrations/20261226000000_report_shares.sql` and click **Run**.
   ("already exists" means it was run before. Go on.)
3. Do the same with `site/supabase/migrations/20261227000000_share_link_access.sql`.

## 2. Netlify: put the site online

1. Sign up at [app.netlify.com](https://app.netlify.com) with GitHub, on the **Free** plan.
2. **Add new project > Import an existing project > GitHub**, allow the `ai-playtester` repo and pick it.
3. Pick a project name. That makes the address: `botspot` gives `https://botspot.netlify.app`, if it's free.
4. Leave the build settings alone. They come from `netlify.toml`.
5. Under **Environment variables**, add these four, then **Deploy**:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | the address from step 3, with `https://` and no `/` at the end |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API Keys: project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | same page: publishable key |
| `SUPABASE_SECRET_KEY` | same page: secret key. Tick **Contains secret values** |

## 3. Discord: let people sign in

1. In Supabase, open **Authentication > Providers > Discord** and copy the **Callback URL**
   (`https://<project-ref>.supabase.co/auth/v1/callback`). Keep the tab open.
2. Open [discord.com/developers/applications](https://discord.com/developers/applications), click
   **New Application**, name it `BotSpot` and create it. People see this name when they sign in.
3. Click **OAuth2**. Under **Redirects**, add the callback URL and **Save Changes**.
4. Copy the **Client ID** and **Client Secret** into the Supabase tab, turn Discord on and **Save**.

## 4. Supabase: send people back to the live site

In **Authentication > URL Configuration**:

- **Site URL**: your Netlify address
- **Redirect URLs**: add `https://<your address>/**` and `http://localhost:3000/**`

## 5. Try it

1. Open the site in a private window, click **Sign in**, then **Continue with Discord**. You land on Reports.
2. Make an upload key in Settings, upload a report from Studio, and open it on the site.
3. Tap **Create a link** on the report and open the link in another private window. It opens without signing in.

## Watch out for

- **Netlify credits**: 300 a month. A deploy of `main` costs 15 and each GB of visits 20. When they run out the
  site goes offline until next month. Merge in batches, and check **Usage & billing** after any big post.
- **Supabase** pauses a free project after a week with no use. Open the dashboard to wake it.
