# Ship 027: Set BotSpot up with one prompt

Status: in review

## Goal
Someone who builds games by talking to an AI copies one prompt, pastes it, and their AI sets BotSpot up with them.
Someone who'd rather do it by hand gets steps that leave nothing out. (Alex, 2026-12-27: the old steps were
confusing. Model: Supabase's "Prompt your agent" card.)

## Done means
- A **Prompt your AI** card on the Download page, and on the Overview until the first report: **Copy prompt** and
  **Connect yourself**.
- Copy prompt makes a new upload key for this person and space, puts it in the prompt and copies it. Clicking again on
  the same page copies the same prompt.
- The prompt fits any Roblox project and any AI app: it looks at what's there first, asks only what's missing, asks
  before it changes anything, and has a path for apps that can't run commands on the person's computer.
- `GET /api/plugin` with a key gives the plugin with that key inside, so nobody pastes it. The plugin puts the key in
  the upload panel by itself.
- **Connect yourself** is one guide from download to first report, for Mac or Windows, each step with what you should
  see, and answers for what usually goes wrong. The key is made right there.

## Rules
- A key can only add reports to its own space. It can't read or delete anything. The page says the prompt has it.
- Nothing from a space (its name, its people) goes into the prompt: someone else may have written it.
- The bots only start when the person clicks Run bots, and a report is only sent when they click Upload.

## Playtest checks (Alex)
- [ ] Copy prompt, paste it into Claude Code on the Mac: it asks first, installs `BotSpot.rbxmx`, and Studio shows the two buttons once
- [ ] Upload report opens with the key and `https://botspothq.netlify.app` already filled in
- [ ] The report calls the game by its name, and uploading works
- [ ] The same prompt in a chat app that can't run commands walks you through by hand

## Out of scope
Browser games (the web runner isn't public yet), reading reports with a key, an MCP server.
