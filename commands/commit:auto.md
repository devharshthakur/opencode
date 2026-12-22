---
description: Explicitly authorize small coherent local commits without routine confirmation
subagent: false
---

Follow the `commit` skill. Confirmation policy: not-required. Invocation authorizes scoped local staging and commits. Accepted arguments: `:max=<n>` (once; `<n>` is a positive integer): the most files one commit may contain. Scope: the remaining input narrows it; without any, all current changes (every tracked change, staged or unstaged, plus every untracked file). No source edits, isolation, amend, push, or PR.

Git snapshot at invocation (current preflight and convention output; do not rerun either, `series.py` re-checks before committing):
!`sh "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills/git-isolation/scripts/preflight.sh" 2>&1`
!`sh "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills/commit/scripts/conventions.sh" 2>&1`

Arguments, scope, and constraints:
$ARGUMENTS
<!-- opencode:skill commit -->
