---
description: Audit and prioritize improvements, optionally within a user scope; plan only selected findings
subagent: false
---

Follow the attached `codebase-improve` skill. If it is not attached, load it with the skill tool. Its additional skill dependencies load only when their own stated condition occurs. Defaults: depth standard, focus all, whole repository. Parse leading arguments under "Command arguments" in `AGENTS.md`; accepted arguments are listed in the skill's "Scope" section. Resolve the remaining input as the optional scope under that section; when a scope is given, audit only that scope. Preserve the selected session model and agent; use this workflow in `dev`, not `chat`.

Audit through evidence-first read-only discovery under `plan`'s shell boundary. No repository writes, Git mutations, implementation dispatch, or publishing before explicit approval. Present findings and wait for selection. Selection is not implementation approval. Selected work follows the `plan`, `cleanup`, and `approval-handoff` skills; default delivery is local, current checkout, uncommitted. This `/improve` task retains default worker authority through nested workflows under the `execution` skill; explicit direct execution remains available.

Project recon at invocation (read-only, local; reuse instead of rediscovering):
!`python3 "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills/codebase-improve/scripts/recon.py" 2>&1`

Input (empty is valid): leading `:` arguments (depth, focus), then files, folders, globs, and/or a prose description:
$ARGUMENTS
<!-- opencode:skill codebase-improve -->
