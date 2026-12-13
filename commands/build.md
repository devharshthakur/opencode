---
description: Execute a supplied plan directly without a separate approval gate (:branch or :worktree to isolate)
subagent: false
---

This invocation is the user's direct plan approval for the concrete plan supplied in `$ARGUMENTS` or an attached file (such as copied `/plan`, `/fix`, `/setup`, or `/improve` output, or a `:brief` handoff). Do not wait for `approve r<N>` or `/approve`, and ignore any copied `Gate:` block inside the supplied plan. Follow the pinned `workflow` skill (`Execute`, `Resources`, `Tests`, `Report`; load it with the `skill` tool only if `skill.workflow` is missing). Execute directly in the current session and selected model (workers only with explicit `/use:worker` or `@worker` opt-in). Delivery: local, uncommitted (never stage, commit, push, or open PRs).

Accepted arguments: `:branch` or `:worktree` (at most one). Base: local `HEAD` unless explicitly overridden.
- `:branch`: branch only; no worktrees, including for verification. Overrides the plan's checkout mode.
- `:worktree`: worktree; preserve the original checkout. Overrides the plan's checkout mode.
- none: honor the supplied plan's `Execution:` isolation mode (current checkout, local branch, or worktree); default to current checkout if unspecified.

Load `git-isolation` only when branch or worktree isolation applies.

Before editing:
- If no concrete plan is supplied (empty input or an unplanned request without scope and steps), stop and ask for the plan (use `/approve` for a pending gate in the current session, or `/plan` / `/quick` for unplanned work).
- If the plan has unanswered questions, contradicts the current checkout, or needs material scope, risk, or authority expansion, stop and ask or present a revised plan behind a `workflow` plan gate (`Gate: plan r<N>`).
- Reuse the invocation preflight snapshot below when still current (re-check if needed) to verify the repository, local base, and working tree. Preserve existing work; ask before touching unclear or overlapping dirty changes.

Execute the supplied plan's exact scope, fixed decisions, and ordered steps (tracked with `todowrite`), validate observable acceptance and required checks, review the full diff, clean disposable resources, and report under `workflow` (`Report`).

Git snapshot at invocation (read-only preflight; re-check before edits if needed):
!`sh "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills/git-isolation/scripts/preflight.sh" 2>&1`

Plan (after any leading `:branch` or `:worktree` argument, or attached file):
$ARGUMENTS
<!-- opencode:skill workflow -->
