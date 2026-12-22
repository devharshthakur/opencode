---
description: Audit and prioritize improvements, optionally within a user scope; plan only selected findings
subagent: false
---

Follow the `codebase-improve` skill. Defaults: depth standard, focus all, whole repository. Accepted arguments are listed in the skill's "Scope" section; the remaining input is the optional scope, and a given scope limits the audit to it.

Audit read-only within `planning`'s "Before approval" limits. Present findings and wait for selection; selection is not approval. Selected work follows `planning` and its plan gate; default delivery is local, current checkout, uncommitted. `/improve` tasks carry worker authority (`worker`, Authority); direct execution remains available.

Project recon at invocation (read-only, local; reuse instead of rediscovering):
!`python3 "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills/codebase-improve/scripts/recon.py" 2>&1`

Input (empty is valid): leading `:` arguments (depth, focus), then files, folders, globs, and/or a prose description:
$ARGUMENTS
<!-- opencode:skill codebase-improve planning gate -->
<!-- opencode:lock plan -->
