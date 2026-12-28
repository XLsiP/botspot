# Ship 028: Move the site to Vercel

Status: in review

## Goal
BotSpot can publish updates again without paying, after Netlify's free credits ran out.

## Done means
- The site builds on Vercel with `site` as its root directory and no other build settings.
- The plugin, the browser runner, the site and the docs all use https://botspothq.vercel.app.
- Pictures and videos are still kept by browsers for 30 days.
- The privacy page names Vercel as the host.
- `docs/launch-steps.md` has the Vercel steps and says what its free plan doesn't allow.

## Rules
- No change to how the bots, reports or uploads work.

## Out of scope
Turning off the Netlify project, a custom domain, and forwarding the old address (Netlify can't publish right now).

## Playtest checks
- [ ] https://botspothq.vercel.app opens in a private window, and signing in works
- [ ] Studio: with the new plugin, Upload report has `https://botspothq.vercel.app` in the Site box, and an upload works
      (a copy that saved the old address keeps it: type the new one in, or use Copy prompt)
- [ ] The report's share link opens in a private window
