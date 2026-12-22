# Isolation

Isolation decides *where* approved work happens: in your current checkout, on a new
branch, or in a separate worktree. This page helps you choose.

## The three modes

| Mode | Start it with | Where the changes go | Your current files |
| :--- | :--- | :--- | :--- |
| Current checkout | `/plan` or `/build` | The branch you're on | Changed in place |
| Branch | `/plan :branch` or `/build :branch` | A new local branch, such as `plan/csv-export` | Same folder, new branch |
| Worktree | `/plan :worktree` or `/build :worktree` | A new branch in a separate folder | Untouched |

`/build` without a flag honors the pasted plan's `Execution:` isolation mode (or
defaults to your current checkout). `/fix` uses the current checkout by default. Ask
for a branch or worktree during planning if you want one.

## Current checkout

The default and the simplest. Changes appear right where you're working. Use it
when your working tree is clean, or when the new work builds on changes you
haven't committed yet.

## Branch

oc creates a `plan/<name>` or `fix/<name>` branch from your current commit and
switches to it. It needs a clean working tree, because switching branches with
uncommitted changes is risky. oc stops rather than stash or move your work.

## Worktree

oc creates a new branch and checks it out in a separate folder outside your
project. Your original checkout isn't touched at all, uncommitted changes included.
Use it when you're in the middle of something else.

Uncommitted changes don't follow you into the worktree. If the task depends on
them, oc asks how to handle that before you approve.

## What isolation never does

- It never fetches, so the base is always your local `HEAD`.
- It never stashes, resets, or discards your work.
- It never commits or pushes.
- It doesn't clean up after itself. The branch or worktree stays for you to review,
  merge, or delete.
