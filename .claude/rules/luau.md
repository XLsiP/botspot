---
paths:
  - "**/*.luau"
---
# Luau rules

StyLua formats; Selene lints; luau-lsp type checks. Don't hand-format.

- `--!strict` at the top of every module in `plugin/src/` (not `Payload/`, see payload.md).
- Services via `game:GetService("Name")` at the top of the file, in alphabetical order.
- `task.*` only. No `wait()`, `spawn()`, `delay()`, `Instance.new(class, parent)`
  (set properties first, `Parent` last).
- Every `WaitForChild` has a timeout, and the code handles `nil` after it.
- Small functions (under ~50 lines), files under ~400 lines, nesting under 4 levels.
- Errors: `pcall` around anything that touches the developer's game or a Roblox API that can
  throw; report the error, never swallow it silently.
- No `print` for debugging in committed code. User-facing Output lines start with `[AI Playtester]`.
- Types: `export type` for any table shape shared between files. Avoid `any` unless the value
  came from JSON or `GetTestArgs`; validate it with `type(...)` checks before use.
- Disconnect connections the code creates for a single wait (see `waitMoveFinished`).
