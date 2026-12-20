# Ship 009: Landing page

Status: in-progress

## Goal
A one-page website in `site/` that explains AI Playtester to a new Roblox developer and lets them
download the Studio plugin, with install steps.

## Done means
- `cd site && npm run build` passes (Next.js static export, TypeScript strict, no type errors).
- The page has: what it does, a real example report, what the bots check, the three personas,
  install steps, and the platform rules we keep.
- **Download** serves `AIPlaytester.rbxm` built by `npm run plugin` (Rojo) from `plugin/`.
- Every report line shown on the page is a line `Summary.luau` really prints for the practice game
  (from `tests/PracticeRun.spec.luau`). No invented findings, no fake stats or testimonials.
- Works at 375 px wide, keyboard focus is visible, `prefers-reduced-motion` turns motion off.
- Design follows `.claude/skills/frontend-design/SKILL.md`; the token plan is in `site/DESIGN.md`.

## Playtest checks
No Studio steps. Alex checks in a browser:
- `cd site && npm install && npm run dev`, open http://localhost:3000 -> page loads, no console errors.
- Click **Download the plugin** -> `AIPlaytester.rbxm` downloads; follow the page's install steps in
  Studio -> the **AI Playtester** button appears in the Plugins tab.
- Hover or tap each report line -> the matching spot lights up on the map.

## Files in scope
- site/**
- .claude/skills/frontend-design/**
- docs/ships/009-landing-page.md, docs/decisions.md, CLAUDE.md (structure + commands), README.md

## Out of scope
- The report upload site, accounts, payments, a waitlist backend
- Any change to plugin/, testgame/ or tests/

## Reviews required
- reviewer (always)
- roblox-api-checker: no
- playtest-designer: no
- security-auditor: yes (website)
- silent-failure-hunter: no

## Open questions
- Domain name and Vercel project (Alex sets these up).
- Long term, ship the plugin through the Creator Store instead of a file download?
