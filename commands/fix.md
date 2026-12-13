---
description: Investigate safely in disposable storage and propose an evidence-backed repair
subagent: false
---

Follow the pinned `fix` skill (entry `skill.fix`); load it with the `skill` tool only if that entry is missing. Read-only discovery first; investigative mutations only in a task-owned disposable environment, never the original checkout. Diagnose the current working source, including uncommitted files. No repair before approval. Repair defaults: current checkout, local `HEAD`, local uncommitted delivery; resolve requested branch/worktree execution in the plan.

Git snapshot at invocation (read-only; re-check before relying on it):
!`git status --short --branch 2>&1 | head -30`
!`git log --oneline -3 2>&1`

Issue:
$ARGUMENTS
<!-- opencode:skill fix workflow diagnosing-bugs -->
<!-- opencode:lock fix -->
