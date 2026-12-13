---
description: Authorize worker execution for this task directly
subagent: false
---

Follow the pinned `worker` skill (entry `skill.worker`); load it with the `skill` tool only if that entry is missing. Stay in the current session and model. This explicit invocation directly authorizes task-scoped worker execution (`workflow`, Authority); ask for no separate approval, and keep the originating workflow's plan, isolation, and delivery gates.

Task (use the current task if omitted):
$ARGUMENTS
<!-- opencode:skill worker workflow agent-handoff -->
<!-- opencode:lock keep -->
