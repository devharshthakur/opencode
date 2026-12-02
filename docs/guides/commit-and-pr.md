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

## Open a pull request: `/pr`

```text
/pr
```

`/pr` does the whole delivery in one go. It commits any remaining changes, pushes
a branch, and creates or updates a GitHub pull request. When it's done, it replies
with only the PR link.

oc never opens a pull request unless you run `/pr`.

### Options

| Option | Meaning |
| :--- | :--- |
| `:base=<branch>` | Branch to merge into. Defaults to `main`. |
| `:remote=<name>` | Remote whose repository receives the PR. Defaults to your push remote, so a fork's parent is never targeted by accident. |
| `:draft` | Open the PR as a draft. |
| `:merges` | Allow merge commits in the outgoing history. They're blocked by default. |

Examples:

```text
/pr :base=dev                      stacked PR onto dev
/pr :remote=upstream               from your fork to upstream main
/pr :base=dev :remote=upstream :draft
```

### Branch rules

- On `main`, `/pr` creates a new `feat/` or `fix/` branch for you.
- On another branch, it reuses that branch only if it started from the base. If
  not, it stops and suggests the right base, such as `/pr :base=dev`.
- It blocks on secrets, merge commits (unless you pass `:merges`), and commits by
  another author.

It never force-pushes, merges, deploys, closes issues, or creates a fork.

::: tip Requirements
`/pr` uses the GitHub CLI. Install `gh` and run `gh auth login` first.
:::
