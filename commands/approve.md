---
description: Send your approval reply for the single pending plan, commit, or github gate
subagent: false
---

This message is the user's direct approval reply, equivalent to typing `approve <id>`; it carries no other authority. State `Approved: <kind> <id>`, re-verify scope, then continue that gate's workflow:

- Plan: the matched plan is pinned as `approved-plan`. Follow the `workflow` skill's Execute section.
- Commit or github: follow the `gate` skill's Approval section, then the `commit` or `gh` skill.
- `:brief`: follow the `gate` skill's `:brief` rule.
- No gate, several gates, or a stale ID: follow the `gate` skill, take no action, and say what is pending.

Accepted arguments: `:brief` (once). The remaining input is the optional gate ID such as `r2`, `c1`, or `g1`.

Git snapshot at this approval (current preflight output; do not rerun it):
!`sh "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills/git-isolation/scripts/preflight.sh" 2>&1`

Approval input:
$ARGUMENTS
<!-- opencode:skill gate -->
<!-- opencode:lock approve -->
