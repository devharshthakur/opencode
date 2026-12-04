---
description: Repair a small, well-defined issue directly
model: opencode-go/deepseek-v4.1-flash#max
subagent: false
---

Request a missing issue description. Invocation authorizes a small, scoped repair and its validation in the current checkout without plan approval; not isolation, staging, commits, publishing, destructive operations, or scope expansion.

Inspect the identified code first and verify the issue instead of assuming the diagnosis. Check current official docs for library or platform behavior. Make the smallest root-cause repair, never a workaround. Run focused checks, review the diff, and report under `workflow` (Report), following its Resources section before creating anything disposable.

If the issue needs substantial investigation, is not well-defined, or would grow beyond a quick fix, stop and suggest `/fix` instead.

Issue:
$ARGUMENTS
<!-- opencode:skill workflow -->
