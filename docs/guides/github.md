# Work with GitHub

`/gh` handles the GitHub side of your work: issues, pull requests, reviews,
releases, Actions runs, repositories, and forks. You describe what you want in plain
words, and oc runs it with the GitHub CLI.

```text
/gh what needs my attention?
/gh open an issue: login fails when the password contains a space
/gh review PR 42
/gh merge PR 42
/gh :repo=someone/project fork it and set me up to contribute
```

Bare `/gh` asks what you want to do.

::: tip Requirements
Install the GitHub CLI and sign in with `gh auth login`. `/gh` acts as the account
`gh` is signed in to.
:::

## Which repository

Without `:repo=owner/name`, `/gh` uses the repository the GitHub CLI picks for the
current folder. It honors `gh repo set-default`, and in a fork it picks the parent.
If your clone has both `origin` and `upstream` and no default is set, it asks.
Every preview and gate names the exact repository and item.

## What runs straight away, and what waits

Every operation falls into one of four tiers.

| Tier | Examples | What happens |
| :--- | :--- | :--- |
| Read | List issues, view a PR, check CI, read logs, search, `gh status` | Runs straight away. |
| Additive | Create an issue, comment, review, label one item, close your own issue, fork, clone, rerun a failed run | oc shows the exact content, then runs it. Only for a single item you asked for. |
| Gated | Merge, anything touching two or more items, closing other people's issues, publishing a release, running a workflow, opening a PR from local work, deleting branches | oc stops at a `github` gate and waits for `approve g1`. |
| Irreversible | Delete a repository or issue, change visibility, force-push, admin merge, branch protection, secrets, collaborators | One operation per gate, with its consequences spelled out. The target is checked again right before it runs. |

Anything not in the list is gated. The full table is in
`skills/gh/references/operations.md`.

A GitHub gate looks like any other [approval gate](../concepts/approval-gates):

```text
Gate: github g1
Ready to run merge of PR #42 on owner/repo, without force-push or admin bypass.
Reply `approve g1` (or `/approve`) to proceed, or describe changes.
```

If the item changed on GitHub since the gate, for example a new commit on the PR,
oc shows a new gate instead of acting.

oc gathers these facts with small read-only scripts in `skills/gh/scripts/`, so it
reads compact summaries instead of raw GitHub output. See
[helper scripts](../reference/skills#helper-scripts).

## Merging

Merges are gated. Unless you name a method, oc rebases a single-commit PR and uses
a merge commit for two or more commits. If the repository doesn't allow that
method, the gate proposes one it does allow. Failing required checks or missing
reviews block the merge.

After merging, oc deletes the head branch on GitHub if it lives in your repository
or fork. It deletes your local copy too, but only when your working tree is clean
and the local branch matches what was merged.

## Contributing to someone else's project

Before posting in a repository you don't own, oc reads its contributing guide,
issue and PR templates, and any AI-use policy, and checks for duplicates. Text it
posts is written in normal prose and appears under your name. It adds no AI note
unless the project's policy asks for one.

Forking, cloning, and adding a new remote run straight away after a preview.
Renaming or repointing existing remotes is gated, so `/gh` adds a fork under a new
remote name unless you approve rewiring `origin`.

## Pull requests from your work

Opening or updating a PR from local changes is covered in
[Commit and open a PR](./commit-and-pr#open-a-pull-request-gh).

## Secrets

`/gh` never prints secret values or passes them on the command line. To set one, it
reads the value from a file or standard input you provide, behind an irreversible
gate.
