# Launch BotSpot for free

About an hour. Works on a Mac or in a phone's browser, but a Mac is easier. No card needed.
Never paste a key or secret into a chat: copy it from one page straight to the other.

## 1. Supabase: update the database

1. Open [supabase.com/dashboard](https://supabase.com/dashboard) and your project, then **SQL Editor**.
2. Paste all of `site/supabase/migrations/20261226000000_report_shares.sql` and click **Run**.
   ("already exists" means it was run before. Go on.)
3. Do the same with `site/supabase/migrations/20261227000000_share_link_access.sql`.

## 2. Vercel: put the site online

1. Sign up at [vercel.com/signup](https://vercel.com/signup): **Hobby**, then **Continue with GitHub**, with the account
   that owns the repo. On the free plan only that person's commits and merges get published.
2. Open [vercel.com/new](https://vercel.com/new), allow the `ai-playtester` repo and click **Import**.
3. **Project Name** makes the address: `botspothq` gives `https://botspothq.vercel.app`, if it's free.
4. **Root Directory**: click **Edit** and pick `site`. **Framework Preset**: Next.js.
5. Under **Environment Variables**, add these four, then **Deploy**:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | the address from point 3, with `https://` and no `/` at the end |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API Keys: project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | same page: publishable key |
| `SUPABASE_SECRET_KEY` | same page: secret key. |

## 3. Sign-in buttons: Google, Discord, GitHub

Each button appears on the site within a minute of being turned on in Supabase, so you can do these one at a time.
All three need the same **Callback URL**, `https://<project-ref>.supabase.co/auth/v1/callback`. Copy it from
Supabase > **Authentication > Sign In / Providers**, on any of the three.

**Discord**
1. [discord.com/developers/applications](https://discord.com/developers/applications) > **New Application**, name it `BotSpot`.
2. **OAuth2 > Redirects > Add Redirect**: the callback URL. **Save Changes**.
3. Copy the **Client ID** and **Client Secret** into Supabase > Discord, turn it on, **Save**.

**GitHub**
1. [github.com/settings/developers](https://github.com/settings/developers) > **OAuth Apps > New OAuth App**.
2. Name `BotSpot`, Homepage URL your site's address, Authorization callback URL the callback URL. **Register application**.
3. **Generate a new client secret**. Copy the Client ID and the secret into Supabase > GitHub, turn it on, **Save**.

**Google**
1. [console.cloud.google.com/auth](https://console.cloud.google.com/auth) > make a project called `BotSpot` > **Get started**.
   App name `BotSpot`, your support email, audience **External**.
2. **Audience > Publish app**. Without this only people you list by hand can sign in.
3. **Clients > Create client > Web application**. Under **Authorized redirect URIs** add the callback URL. **Create**.
4. Copy the Client ID and secret into Supabase > Google, turn it on, **Save**.

Google's page says "continue to `<project-ref>.supabase.co`" until there's a custom domain. That's expected.

## 4. Supabase: send people back to the live site

In **Authentication > URL Configuration**:

- **Site URL**: your Vercel address
- **Redirect URLs**: add `https://<your address>/**` and `http://localhost:3000/**`

## 5. Email and password

The site has to send an email to prove an address is real, and Supabase's own sender only reaches your team. A free
Gmail account made for BotSpot can send them (about 500 a day) and can also be the public contact address.

1. Make the Gmail account, turn on **2-Step Verification**, then make an app password named `BotSpot` at
   [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
2. Supabase > **Authentication > Emails > SMTP Settings**, turn on custom SMTP:
   sender email and username: the Gmail address. Sender name: `BotSpot`. Host: `smtp.gmail.com`. Port: `465`.
   Password: the app password, without spaces.
3. **Emails > Templates**. For each one, set the subject and replace the whole message with the file from
   `site/supabase/templates/`:

   | Template | Subject | File |
   | --- | --- | --- |
   | Confirm signup | Welcome to BotSpot | `confirm-signup.html` |
   | Magic link | Your BotSpot link | `magic-link.html` |
   | Reset password | Choose a new BotSpot password | `reset-password.html` |
4. Leave **Confirm email** on (Sign In / Providers > Email). Off, anyone could register someone else's address.
5. Vercel > the project > **Settings > Environment Variables**: add `EMAIL_SIGN_IN` = `on`, then deploy again. Until then the site shows only
   the buttons from step 3.

## 6. Try it

1. Open the site in a private window, click **Log in**, then try each button, and make an account with an email. Each lands on the Overview.
2. Make an upload key in Settings, upload a report from Studio, and open it on the site.
3. Tap **Create a link** on the report and open the link in another private window. It opens without signing in.

## Watch out for

- **Vercel's free plan** is for personal or non-commercial use, and Vercel can take a free site down without notice.
  Move to a paid plan before charging anyone. If the site is ever turned off, `netlify.toml` still works on Netlify.
- **AI training**: on the free plan Vercel may train AI on what's in the account unless you turn it off in the team's settings.
- **Sign-in emails**: Supabase allows 30 an hour at first. Raise it under **Authentication > Rate Limits**.
- **Supabase** pauses a free project after a week with no use. Open the dashboard to wake it.
