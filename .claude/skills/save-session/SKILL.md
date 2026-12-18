---
name: save-session
description: Save the current session's state (ship, what was done, what failed, what's next) to .claude/sessions/ so a later session can resume exactly where this one stopped. Use at the end of a session, before /compact, and before long stages.
---

# Save session

Cloud containers are wiped when a session ends, so the note must be committed on the ship branch.

1. Gather facts (don't rely on memory alone):
   - `git branch --show-current`, `git status --short`, `git diff main...HEAD --stat`
   - The active spec in docs/ships/ (Status not `done`) and its "Done means" list
   - The latest check results (run `verify quick` if you have none from this session)
2. Write or append to `.claude/sessions/<YYYY-MM-DD>-<branch with / replaced by ->.md` (UTC date):

   ```markdown
   ## Session summary <HH:MM UTC>
   Ship: NNN <name> (docs/ships/NNN-name.md), stage: tests | build | review | PR
   Done:
   - <each "Done means" line met, with the test or command that proves it>
   Tried and failed:
   - <approach> -> <why it failed> (so nobody retries it blindly)
   Open:
   - <what's left, in order>
   Playtest checks: <not run | run by Alex on <date>: results>
   Blockers / questions for Alex:
   - <none or list>
   Next step: <the exact first action for the next session>
   Checks: unit <n passed>, stylua <ok>, selene <ok>, luau-lsp <ok>
   ```
3. Commit it with the work in progress: `git add .claude/sessions/ && git commit -m
   "chore(session): save notes for ship NNN"`. Do not push unless the ship flow says so.

Keep it under ~60 lines. Facts and file paths, no narration. Never include secrets, `.env`
contents, or raw reports from real developers' games.
