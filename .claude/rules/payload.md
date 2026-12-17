---
paths:
  - "plugin/src/Payload/**"
---
# Payload rules (code that runs inside someone else's game)

These files are copied as source text into the developer's place for one test.

- Self-contained: no `require`. Nothing outside this file exists in the developer's game.
- Do nothing unless the plugin started the test (`GetTestArgs().playtester == true` on the server,
  `ReplicatedStorage.PlaytesterEvent` existing on the client).
- Never change the developer's instances, data stores, or scripts. Read only, plus the bot's own
  character and inputs. The one instance created is the `PlaytesterEvent` RemoteEvent.
- Server: validate every remote message (`ALLOWED_KINDS`, `type(...)` checks, size caps).
- Keep the report small: cap events, errors and path samples. `EndTest` gets one JSON string.
- Non-strict mode (no `--!strict`): strict produces false errors on dynamic report tables, but
  annotate function parameters and returns anyway.
- Any new event kind is added in BotClient, BotServer `ALLOWED_KINDS`, Summary, and
  docs/report-format.md in the same PR.
