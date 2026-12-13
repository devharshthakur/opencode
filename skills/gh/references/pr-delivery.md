# Deliver a PR from local work

Read when the user asks to open, create, or update a PR from the current
checkout. It is gated: everything through step 3 is read-only, and staging,
commits, branch creation, push, label creation, and `gh pr create/edit` wait for
an approved `g<N>`. Use the [output templates](templates.md) for the body and
chat result, and the [target rules](targets.md) for resolution.

1. Start from the command's preflight snapshot; inspect index and unstaged and
   untracked content. Preserve unrelated work and the existing index. Secrets or
   staged changes outside the delivery scope block delivery.
2. Map the request to resolver arguments: base branch (`:base=<branch>`, default
   `main`), target remote (`:remote=<name>`, default the push remote), `:draft`,
   and `:merges` (allow merge commits in outgoing history). Run the resolver
   once, checkout as workdir, each argument as a separate single-quoted word:
   `sh <gh-base>/scripts/pr-target.sh [':base=<branch>'] [':remote=<name>'] [':draft'] [':merges']`,
   where `<gh-base>` is this skill's base directory. It is a trusted read-only
   helper: run it, do not read it. It never fetches or mutates.
   - Exit `2`: the mapped arguments are invalid; correct the mapping and rerun once.
   - Exit `3`: report every `BLOCKER:` line verbatim with the plain-English
     request that would proceed. Exception: a missing or stale base ref allows
     exactly `git fetch <remote> <base>` for the named ref, then rerun once.
   - Exit `0`: use its `key: value` facts as the target record (`head_action`,
     `gh_head_arg`, `existing_pr`, repositories, branches). Do not re-derive them.
3. Prepare the gate content: delivery scope is all uncommitted changes plus
   every commit ahead of `<remote>/<base>`. For uncommitted changes, load
   `commit` with the exact scope and `Confirmation policy: not-required`, and
   show its commit table without its gate block. For `head_action: create-branch`,
   name an unused `feat/<slug>` or `fix/<slug>`. Draft the title (Conventional
   Commit `<type>[scope][!]: <description>`, normally at most 72 characters) and
   the body from the [PR body template](templates.md#pr-body) unless repository
   templates require another layout; read `GLOSSARY.md` if present. For an
   existing PR, read its title, body, and labels; preserve human content and
   labels. The gate lists the commit table, resolver arguments, base/head
   repositories and branches, branch action, draft state, title, body, and type
   label.
4. After approval and re-verification: create the branch if needed (preserve
   uncommitted work in place; no stash, reset, or clean), let `commit` create
   the commits, and rerun the resolver with the same arguments. It must report
   `result: ready`, `head_action: reuse`, and the final `existing_pr`; review
   the complete outgoing diff against the base ref yourself. Secrets, an empty
   diff, or commits that differ from the gate stop delivery.
5. Ensure the Conventional Commit type label exists in the base repository;
   create it only if absent, never `--force`. Push only the verified head to its
   explicit remote and ref with a normal push; rejection blocks. Recheck for a
   matching open PR, then `gh pr create` with explicit `--repo`, `--base`,
   `--head` (`<owner>:<branch>` across repositories), `--title`, `--body-file`,
   `--label`, and `--draft` only when requested; or `gh pr edit` on the exact
   existing PR, changing base or draft state only when requested.
6. Read back URL, base/head, title, body, labels, draft state, and published
   head SHA. A failed command can still create a PR: inspect remote state before
   any retry. Never duplicate a PR or repeat completed commits. On success,
   reply with only the verified PR URL.
