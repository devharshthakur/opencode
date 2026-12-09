---
name: commit
description: Safely create explicitly authorized, scoped local commits under the caller's confirmation policy
metadata:
  opencode/autoinvoke: false
---

# Commit

The caller supplies task scope or a default-scope policy, confirmation policy, and
optional grouping policy; this skill grants no authority. Loading it or asking
about commit messages does not approve staging.

Use the [fixed output templates](references/output.md) for all callers,
including automatic and PR-scoped commits. Keep exact messages verbatim.

**Mandatory table:** every commit proposal, standalone result, and standalone blocker
MUST open with the commit table from `references/output.md`, for every caller and
every display request. Read that file before composing any of them. Prose, lists,
per-commit code blocks, or a reply without the table are invalid; rewrite before
sending. A request to change the display format does not waive this.

## Inspect

1. Start from the command's invocation snapshot: `preflight.sh` output (branch,
   status with every untracked file listed individually, staged/unstaged
   statistics) and `scripts/conventions.sh` output (recent commit subjects and
   convention files). Both are trusted read-only helpers; run them, do not read
   them. For any missing output (no snapshot, or a caller such as `/gh` PR delivery
   whose snapshot lacks conventions), run the missing helper with the checkout as
   workdir: `sh ../git-isolation/scripts/preflight.sh` or `sh scripts/conventions.sh`,
   both resolved against this skill's base directory. A section marked
   `[truncated ...]` must be inspected separately. Then inspect full staged and
   unstaged diffs and untracked contents; statistics are not ownership proof.
   Read any listed convention file before proposing messages.
2. Attribute every included path/hunk to the requested scope. Arguments may narrow
   scope. When the caller gives no scope and defines the default as current changes,
   the scope is every tracked change, staged or unstaged (modification or deletion),
   plus every untracked file, enumerated individually. Stop for unclear ownership,
   secrets, staged changes outside a supplied narrower scope, or mixed unrelated
   hunks under that narrower scope.
3. If no in-scope changes remain, report "nothing to commit" and stop.

## Propose

- Prefer repository message conventions; otherwise Conventional Commits:
  `<type>[optional scope][!]: <description>`, optional body and verified footers.
- Use a verified scope or omit it. Short imperative description, no trailing
  period, header about 72 characters. A body is optional for trivial self-explanatory
  changes; otherwise briefly explain what/why. Write prose in lowercase. In the
  description, body, and footers, wrap identifiers, paths, npm package names, and
  web technology names used by the project (languages, frameworks, libraries,
  tools, package managers) in backticks, preserving their original casing. Leave
  the `type(scope)!:` prefix untouched, including a technology name used as the
  scope, and never double-wrap an existing code span. Never invent a breaking
  change.
- Default to small, coherent commits: one concern per commit, in dependency order,
  each independently reviewable and not knowingly broken. Keep tightly coupled
  changes together; path or hunk count alone is not a reason to split. If unrelated
  concerns share a path, keep that path in one commit or stop for a revised grouping.
  When the caller requests one commit or a specific grouping, follow that instead.
- Retain the exact path-to-commit mapping and full messages for execution. Present
  the ordered messages and file counts as the commit table in `references/output.md`,
  not individual paths, unless asked. Requested branch or merge steps go in its
  Item/Value table.
  With confirmation required, obtain direct approval before staging or committing,
  using the [approval gate protocol](../shared/workflow/SKILL.md#approval-gate)
  (`c<N>` IDs, resolution rules, scope re-check).
  Changed paths, grouping, or messages require renewed approval (next `c<N>`) even if counts
  match. If the exact mapping cannot be recovered after interruption, reconcile
  it and obtain renewed approval before proceeding. With not-required policy,
  proceed within the explicit invocation's scope.

## Create and verify

1. Create the approved series in order. For each commit:
   - Mark untracked paths with `git add -N -- <paths>` so the pathspec resolves;
     this does not stage their content. Never use `git add .`, `git add -A`, or
     `git commit -a`.
   - Review `git diff HEAD -- <paths>`, the exact working-tree content the commit
     will include. Confirm every path/hunk belongs to this commit and contains no
     secrets. If a path has both staged and unstaged changes, stop: path-level
     grouping cannot preserve the partial selection. If an unexpected hunk or
     secret appears, stop and preserve the index.
   - Commit only those paths with `git commit -m ... -- <paths>`, using one `-m`
     per paragraph, not literal `\n`. This leaves changes staged for other commits
     untouched. Respect hooks and checks; never disable them to make a commit
     succeed. No destructive Git, amend, rebase, force-push, source edits,
     isolation, push, or PR under this workflow.
2. If a commit or hook fails, stop the series. Preserve completed commits, the
   remaining changes, and the index; report the blocker instead of retrying blindly
   or folding the failure into a later commit.
3. Verify each hash, complete message, included files, the final remaining changes,
   and staged status. Report actual validation and leave commits local.

## Pre-send check

Before sending any proposal, result, or blocker, verify:

1. The reply opens with the commit table from `references/output.md`.
2. The table has exactly the columns `ID`, `Type`, `Subject`, `Body`, `Files`.
3. Every commit is one row. No commit is described only in prose or a code block.
4. Branch, merge, push/PR, check, and remaining-state details are Item/Value rows,
   not prose.

If any check fails, rewrite the reply before sending.

Never offer or suggest a PR at completion. When invoked inside `gh` PR delivery, return local
commit evidence to that workflow; do not independently publish.

**Done when:** only authorized changes are committed in the approved series and
verified, or a precise blocker is reported with work/index preserved. Tool
permissions still apply even when routine confirmation is skipped.

## Dependencies

None. The preflight helper is read-only inspection, not an isolation dependency.
