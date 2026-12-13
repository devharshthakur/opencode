---
description: Send your approval reply for the single pending plan, commit, or github gate
subagent: false
---

This message is the user's direct approval reply, equivalent to typing `approve <id>`; it carries no other authority. Apply the `workflow` skill's Approval gate exactly: resolve the gate, state `Approved: <kind> <id>`, re-verify scope, then continue that gate's workflow (commit gate: the `commit` skill under its confirmation policy; github gate: the `gh` skill, loading it with the `skill` tool if `skill.gh` is not pinned; plan gate: `workflow` Execute). If no gate, several gates, or a stale ID is pending, or `:brief` is used on a commit or github gate, take no action and say what is pending.

Accepted arguments: `:brief` (once). The remaining input is the optional gate ID such as `r2`, `c1`, or `g1`.

Approval input:
$ARGUMENTS
<!-- opencode:skill workflow -->
<!-- opencode:lock approve -->
