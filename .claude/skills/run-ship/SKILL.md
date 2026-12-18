---
name: run-ship
description: Run one AI Playtester ship end to end (spec -> tests -> code -> review -> PR) by delegating to specialist agents. Use when asked to run, build or execute a ship from docs/ships/.
---

# Run a ship

Input: a ship number or spec path, e.g. `/run-ship 002` or `/run-ship docs/ships/002-report-site.md`.
Argument: $ARGUMENTS

Track each stage with TodoWrite so progress is visible.

## 0. Prepare
- If `.claude/sessions/` has a note for this ship, read it first (`resume-session`).
- Find the spec in docs/ships/. If none exists or it lacks "Done means" and "Playtest checks",
  delegate to **spec-writer** first. If the idea is bigger than one ship, delegate to **planner**
  and stop with the split.
- Create the branch: `git checkout -b ship/NNN-short-name` from an up-to-date main.
- Set the spec's `Status: in-progress`.

## 1. Tests first -> test-author (skip if the ship changes no pure logic; say so)
Delegate with: spec path, files in scope, "write failing tests only".
Verify yourself: `lune run tests/run` shows the new tests failing for the right reason.

## 2. Build -> implementer
Delegate with: spec path, files in scope, the failing test names.
Verify yourself with the `verify` skill.
If tests pass but only format/lint/types fail, delegate to **check-fixer** instead of another
implementer run.
Retry limit: if not green after 2 implementer runs (plus at most 1 check-fixer run), stop and go
to step 6 with status BLOCKED.

## 3. Review (run these in parallel)
- **reviewer**: always.
- **roblox-api-checker**: if the diff uses an engine API not used before this ship.
- **playtest-designer**: if the diff changes bot behavior, Summary, or testgame/.
- **security-auditor**: if the diff touches plugin/src/Payload/, remotes, HTTP, uploads, the
  website, or config.
- **silent-failure-hunter**: if the diff touches plugin/src/Payload/, Runner.luau or Summary.luau.

## 4. Fix loop
If any BLOCKING findings: delegate to **implementer** with the exact findings, then re-run only
the reviewers that raised them. Max 2 fix rounds; then stop with status NEEDS-HUMAN. Ignore
non-blocking findings here; list them in the PR.

## 5. Record -> scribe
Delegate with: spec path, final check output, review findings, playtest-designer's trap lines.
Then run `save-session` so the branch carries a note of what happened.

## 6. Open the PR
- Run the `verify` skill one last time; paste its table into the PR body.
- Push the branch: `git push -u origin ship/NNN-short-name`
- `gh pr create --title "Ship NNN: <name>" --body-file .claude/tmp/pr-body.md`
- Never merge. Never push to main.

## Final report (your last message)
```
Ship NNN: <name> — DONE | BLOCKED | NEEDS-HUMAN
PR: <url>
Checks: unit <x passed>, stylua clean, selene clean, luau-lsp clean
Reviews: reviewer <ok/n blocking fixed>, api-checker <ok/skipped>, playtest-designer <ok/skipped>,
         security <ok/skipped>, silent-failure <ok/skipped>
Waiting on Alex: run the Playtest checks in Studio (<n> steps, listed in the PR)
Questions for Alex: <none or list>
```
