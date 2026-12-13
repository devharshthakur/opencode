# Commit and open a PR

Approving a plan never commits anything. When your changes are ready, you choose
how to deliver them: commits you review first, commits made straight away, or a
full pull request.

## Review commits first: `/commit`

```text
/commit
/commit only the docs changes
```

oc groups your changes into small, coherent commits that follow your repository's
existing message style. It shows them as a table:

| ID | Type | Subject | Body | Files |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `feat(export)` | add CSV export to reports | - | 3 |
| 2 | `docs` | document the export button | - | 1 |

The table ends with `Gate: commit c1`. Reply `approve c1` (or `/approve`) to
create the commits. Ask for any change, and you get `c2` to review.

With no extra text, `/commit` covers all current changes: staged, unstaged, and
new files. Add a description to narrow it.

## Commit straight away: `/commit:auto`

```text
/commit:auto
```

Same grouping and table, but oc creates the commits without waiting. Running the
command is the approval. It still stops if it finds a secret, files it isn't sure
belong to the task, or staged changes outside the scope you gave.

Neither command amends, pushes, or opens a pull request.

## Open a pull request: `/gh`

```text
/gh open a PR
/gh open a draft PR into dev
/gh open a PR from my fork to upstream main
```

Ask `/gh` for a pull request in plain words. It works out the target, groups any
remaining changes into commits, and drafts the title and description. Then it stops
at a GitHub gate that shows the commit table, the base and head repositories and
branches, whether it's a draft, and the exact title and body:

```text
Gate: github g1
Ready to run PR delivery on owner/repo, without force-push, merge, or issue closure.
Reply `approve g1` (or `/approve`) to proceed, or describe changes.
```

Nothing is staged, committed, or pushed until you approve. After approval, oc
commits, pushes the branch, and creates or updates the pull request. It replies
with only the PR link.

oc never opens a pull request unless you ask `/gh` and approve its gate. For
everything else `/gh` does with issues, PRs, releases, and repositories, see
[Work with GitHub](./github).

### What you can say

| Say | Meaning |
| :--- | :--- |
| "into `<branch>`" | Branch to merge into. Defaults to `main`. |
| "to upstream", "to `<remote>`" | Remote whose repository receives the PR. Defaults to your push remote, so a fork's parent is never targeted by accident. |
| "draft" | Open the PR as a draft. |
| "allow merge commits" | Allow merge commits in the outgoing history. They're blocked by default. |

### Branch rules

- On `main`, `/gh` creates a new `feat/` or `fix/` branch for you.
- On another branch, it reuses that branch only if it started from the base. If
  not, it stops and names the right base, such as "open a PR into dev".
- It blocks on secrets, merge commits (unless you allow them), and commits by
  another author.

PR delivery never force-pushes, merges, deploys, closes issues, or creates a fork.

::: tip Requirements
`/gh` uses the GitHub CLI. Install `gh` and run `gh auth login` first.
:::
