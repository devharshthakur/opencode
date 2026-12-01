---
description: Plan with the current model; approval implements locally (:branch or :worktree to isolate)
subagent: false
---

Follow `plan`; load it if not attached. Parse leading arguments under "Command arguments" in `AGENTS.md`. Accepted: `:branch`, `:worktree`; at most one. Anything else starting with `:` stops the command: list the accepted arguments.

Isolation and base by argument:
- none: current checkout. Base: local `HEAD`.
- `:branch`: branch only; no worktrees, including for verification. Base: local `HEAD` unless explicitly overridden.
- `:worktree`: worktree; preserve the original checkout. Base: local `HEAD` unless explicitly overridden.

Delivery: local, uncommitted.

Git snapshot at invocation (read-only; re-check before relying on it):
!`git status --short --branch 2>&1 | head -30`
!`git log --oneline -3 2>&1`

Task (the input after any leading arguments):
$ARGUMENTS
<!-- opencode:skill plan ponytail -->
