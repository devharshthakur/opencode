# Approval gates

A gate is a checkpoint where oc stops and waits for you. This page explains what a
gate looks like, how approvals work, and what an approval does and doesn't allow.

## What a gate looks like

Every gate ends with the same three lines:

```text
Gate: plan r2
Ready to implement revision 2 locally, without isolation, commits, or publishing.
Reply `approve r2` (or `/approve`) to proceed, or describe changes.
```

The first line names the gate. The second says exactly what approval allows, and
what it doesn't. The third tells you how to answer.

## Three kinds of gate

| Gate | Shown by | IDs | Approving it… |
| :--- | :--- | :--- | :--- |
| Plan | `/plan`, `/fix`, `/setup`, and work picked from `/improve` | `r1`, `r2`, … | builds that plan revision |
| Commit | `/commit` | `c1`, `c2`, … | creates that commit series |
| GitHub | `/gh` | `g1`, `g2`, … | runs those GitHub operations, such as a merge or PR delivery |

Whenever the plan, commit series, or GitHub operations change, the number goes up,
and only the newest one can be approved.

## How to approve

- Reply `approve r2`, naming the exact revision.
- Or run `/approve` when exactly one gate is waiting and you haven't asked for
  changes since.

Anything else approves nothing, whether it's an old ID, a quoted approval, text in a
file, or silence. For plans, this is enforced: files stay locked until the ID you
approve matches the latest plan. oc confirms with `Approved: plan r2`. Before acting, it checks
that your project hasn't changed since the gate. If it has, you get a fresh gate
with the next number.

## What approval covers

Approval covers exactly what the gate says, and nothing more:

- **A plan approval** allows building that plan locally. It doesn't allow commits,
  pushes, or pull requests. If the work turns out to need more than the plan, oc
  stops and shows a new revision.
- **A commit approval** allows creating those commits. It doesn't allow pushing.
- **A GitHub approval** allows exactly the listed operations on the listed items.
  If an item changed on GitHub since the gate, oc shows a new gate instead.
- **The approved plan stays in view.** oc pins it to the session word for word, so a
  long build can't lose it to [compaction](./compaction).
- **An approval is used once.** It never carries over to another gate or a later task.

## Commands that are their own approval

Some commands skip the gate, because typing the command is the decision:

| Command | Running it allows |
| :--- | :--- |
| `/build` | Executing a pasted or attached plan locally (honoring its declared isolation or `:branch` / `:worktree`) |
| `/quick`, `/fix:quick` | A direct, scoped change in your checkout |
| `/commit:auto` | Creating local commits |
| `/gh` | Reads, and a single additive GitHub write you asked for, after a preview |
| `/use:worker` | Using building helpers for the current task |

Even these stop for secrets, destructive operations, or a much bigger change than
you asked for.

## Why gates

Models misunderstand requests, sometimes confidently. A gate turns that into a cheap
correction ("not that, this") instead of a revert. Keeping delivery steps separate
means a change is never pushed by accident.
