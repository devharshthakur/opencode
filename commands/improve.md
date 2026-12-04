---
description: Audit and prioritize improvements, optionally within a user scope; plan only selected findings
model: opencode-go/deepseek-v4.1-flash#max
subagent: false
---

Follow the pinned `codebase-improve` skill (entry `skill.codebase-improve`); load it with the `skill` tool only if that entry is missing. Defaults: depth standard, focus all, whole repository. Accepted arguments are listed in the skill's "Scope" section; the remaining input is the optional scope, and a given scope limits the audit to it.

Audit read-only under `plan`'s shell boundary. Present findings and wait for selection; selection is not approval. Selected work follows `plan` and the `workflow` skill; default delivery is local, current checkout, uncommitted. `/improve` tasks carry worker authority (`workflow`, Authority); direct execution remains available.

Project recon at invocation (read-only, local; reuse instead of rediscovering):
!`python3 "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills/codebase-improve/scripts/recon.py" 2>&1`

Input (empty is valid): leading `:` arguments (depth, focus), then files, folders, globs, and/or a prose description:
$ARGUMENTS
<!-- opencode:skill codebase-improve plan workflow -->
