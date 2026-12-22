---
name: commit
description: Safely create explicitly authorized, scoped local commits under the caller's confirmation policy
metadata:
  opencode/autoinvoke: false
---

# Commit

The caller supplies scope, confirmation policy, and optional grouping and file limit;
this skill grants no authority. Loading it or asking about commit messages does not approve staging.

`scripts/series.py` checks the series, prints every table, and creates the commits. It
is trusted: run it without reading it, with the checkout as workdir. Its Markdown is
the reply: send it unchanged, with nothing before or after it, whatever display format
is requested. Never stage or commit by hand.

## Inspect

1. Use the snapshot in the command's message: branch, status, statistics, recent
   subjects, and convention files. Only when there is none (such as `/gh` PR delivery),
   run `sh ../git-isolation/scripts/preflight.sh` and `sh scripts/conventions.sh`,
   resolved against this skill's base directory. Inspect a `[truncated ...]` section
   separately. Read any listed convention file.
2. Read the full staged and unstaged diffs and untracked contents, and attribute every
   path to the requested scope. Without a scope, include every tracked change and every
   untracked file. Stop for unclear ownership, secrets, or mixed unrelated hunks under
   a narrower scope.

## Propose

- Prefer repository message conventions; otherwise Conventional Commits:
  `<type>[optional scope][!]: <description>`, optional body and verified footers.
- Use a verified scope or omit it. Short imperative description, no trailing
  period, header about 72 characters. A body is optional for trivial self-explanatory
  changes; otherwise briefly explain what/why. Write prose in lowercase. In the
  description, body, and footers, wrap identifiers, paths, npm package names, and
  web technology names used by the project (languages, frameworks, libraries,
  tools, package managers) in backticks, preserving their original casing. Leave
  the `type(scope)!:` prefix untouched, and never double-wrap an existing code span.
  Never invent a breaking change.
- Default to small, coherent commits: one concern per commit, in dependency order,
  each independently reviewable and not knowingly broken. Keep tightly coupled
  changes together. If unrelated concerns share a path, keep that path in one commit
  or ask. When the caller requests a specific grouping, follow it.
- With a file limit (`:max=<n>`), add `"max": <n>` to every series until the user
  changes it. It overrides the grouping rules above: split a larger change into
  consecutive commits in dependency order, each with a message for its own part and
  working on its own where the limit allows. A rename counts as two files.

Pass the series on stdin. Every changed path belongs to exactly one commit, or to
`leave` when it is outside the scope. A rename is two paths, the old and the new.

```sh
python3 <skill-base>/scripts/series.py propose c1 <<'JSON'
{"commits": [{"message": "feat(api): add x\n\nwhy it matters", "paths": ["src/x.ts"]}], "leave": []}
JSON
```

| Confirmation policy | Command |
| :--- | :--- |
| required | `propose c<N>` prints the table and its [gate](../shared/gate/SKILL.md). Send it and stop. Any change to paths, grouping, or messages uses the next ID. After approval, run `apply c<N>` once. |
| not-required | `auto c<N>` checks and creates the series in one call. |
| inside `/gh` PR delivery | `propose c<N> --no-gate` for the table in the `github` gate, then `apply c<N>` after that gate is approved. |

## Blocked

Exit `3` means nothing more was committed; completed commits, remaining work, and the
index are preserved. Correct a wrong series and propose it again. Otherwise report the
printed table and stop:

- **Possible secret:** never repeat the value. Only after the user confirms a false
  positive, add the path to `not_secret`.
- **Files or `HEAD` changed:** inspect the change, then propose the next ID.
- **Hook failure:** report it. Never retry blindly, disable a hook, or work around it.

No amend, rebase, force-push, source edits, isolation, push, or PR under this workflow.
Inside `/gh` PR delivery, return the result to that workflow instead of replying with it.
