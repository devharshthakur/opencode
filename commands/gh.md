---
description: Run GitHub operations with the gh CLI, including PR delivery, behind previews and github gates
subagent: false
---

Follow the pinned `gh` skill (entry `skill.gh`); load it with the `skill` tool only if that entry is missing. Authorize its dependency manifest only at written triggers. Execute directly in `dev` with the current session model; no worker. This invocation authorizes read operations and the single explicitly requested additive operations in the skill's `references/operations.md`, after their preview. Every gated or irreversible operation, including PR delivery from local work (staging, commits, branch creation, push, label creation, PR creation or update), needs an approved `github g<N>` gate; irreversible operations get one gate each. Preserve unrelated work; stop for an ambiguous repository or target. Syntax: `/gh [:repo=<owner>/<name>] [<request>]`; `:repo=` at most once; reject other arguments. With no request, ask what to do.

Git snapshot at invocation (read-only, local only; re-check before any write):
!`sh "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/skills/git-isolation/scripts/preflight.sh" 2>&1`
!`printf '\n## Recent commits\n'; git --no-pager log --oneline -5 2>&1`

Arguments and request:
$ARGUMENTS

<!-- opencode:skill gh workflow -->
