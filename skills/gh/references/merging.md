# Merging pull requests

Read before any PR merge or `--admin` merge. A merge is gated (`g<N>`); an
`--admin` merge is irreversible-tier and gets its own gate.

1. Run `merge-plan.sh` (`:method=` only when the user names one). It reads
   commits, mergeability, required checks, review decision, permission, and
   allowed methods. Report every `BLOCKER:` line; failing required checks or
   missing required reviews block the merge.
2. Method, as `merge-plan.sh` reports it unless the user names one: exactly one
   commit uses `--rebase`; two or more use `--merge`; a disallowed default falls
   back to an allowed method, named in the gate. Pass `--match-head-commit` with
   its `match_head_commit` SHA. Repositories with a merge queue may enqueue or
   auto-merge instead; say so.
3. After the merge, delete the remote head branch only if it lives in the user's
   repository or fork and still exists. Then delete the local branch only when
   the checkout has it, the working tree is clean, and its tip equals the merged
   PR head SHA (rebase and merge commits make `git branch -d` refuse, so this
   SHA check is the safety proof): switch to the base branch if the head branch
   is checked out, then `git branch -D <branch>` for that exact branch.
   Otherwise keep it and report why. `merge-plan.sh` reports both decisions as
   `remote_branch_delete` and `local_branch_delete`; list them in the gate. Do
   not pass `--delete-branch` to `gh pr merge`; delete explicitly.
