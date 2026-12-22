# Plan and build a feature

Use `/plan` for anything bigger than a one-line edit: new features, refactors,
config changes, or anything touching several files. This guide covers the full
cycle and the options you can use along the way.

## 1. Describe the task

```text
/plan Add CSV export to the reports page
```

Be as specific as you like. Naming a folder, a constraint ("keep the public API
unchanged"), or what "done" means saves a round of questions.

If you already settled a design with `/discuss`, point the plan at it, and its
decisions are treated as settled:

```text
/plan Build the export feature from design d2
/plan Implement docs/design/csv-export.md
```

## 2. Answer the questions

oc reads the relevant code first and never asks what it can find out itself. Then
it asks about the things only you can decide: scope, behavior, naming, edge cases.
Each question offers choices, with the recommended one first. You can always type
your own answer instead.

Planning is read-only. No files change, nothing is installed, and Git is untouched.

## 3. Read the plan

The plan has a title, a revision such as `r1`, and these parts:

| Part | What it tells you |
| :--- | :--- |
| Goal and scope | What will be done, and what won't |
| Decisions | The choices you made and their tradeoffs |
| Steps | Numbered tasks (`T1`, `T2`, …), each with a visible result |
| Validation | How oc will prove the work is correct |
| Execution | Where the work happens and what is off-limits |
| Risks | Anything that could go wrong, if there's anything material |

It ends with a gate:

```text
Gate: plan r1
Ready to implement revision 1 locally, without isolation, commits, or publishing.
Reply `approve r1` (or `/approve`) to proceed, or describe changes.
```

## 4. Revise or approve

To change the plan, just say what you want. oc writes the next revision (`r2`), and
the old one can no longer be approved.

To approve, reply `approve r1`, or run `/approve` when exactly one plan is waiting.
oc confirms `Approved: plan r1`, checks that your project hasn't changed since
planning, and starts building. In a long session it first
[compacts the conversation](/concepts/compaction); the plan itself is kept word for word.

## 5. Watch it build

oc works through the steps in order and shows progress in the todo list. For each
step it runs the planned checks. At the end it reviews the whole diff for unrelated
changes, leftover files, and secrets. Then it reports what changed, how each part
was checked, and anything it skipped.

Your changes stay local and uncommitted. When you're happy, see
[Commit and open a PR](./commit-and-pr).

## Options

### Work on a branch or in a worktree

By default, oc builds in your current checkout. Two options isolate the work:

```text
/plan :branch Add CSV export
/plan :worktree Add CSV export
```

`:branch` creates a local feature branch. `:worktree` creates a separate working
folder, so your current checkout stays exactly as it is. See
[Isolation](/concepts/isolation).

### Hand the plan to another model

To save cost in a fresh session, copy the plan from `/plan`, open a new session with
a different model, and paste it into `/build`:

```text
/build <pasted plan>
```

Running `/build` approves and executes the plan directly without another approval
turn, honoring the plan's `Execution:` isolation mode (or `:branch` / `:worktree` if
you pass one).

To hand off inside the same session instead, reply `approve r1 :brief` to approve
the plan and write a short, self-contained brief. Paste it into `/build` in a new
session.

### Let helpers build it

Run `/use:worker` before or after approving, and oc can hand approved steps to the
`implement` or `ui` helpers. See [Use workers](./use-workers).

## Tips

- One task per session keeps the context focused.
- For a two-line change, `/quick` is faster; see [Quick tasks](./quick-tasks).
- Approval covers exactly the approved plan. If the work needs more, oc stops and
  shows a new revision instead of quietly growing the scope.
