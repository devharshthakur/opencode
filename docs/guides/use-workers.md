# Use workers

By default, your session does all the work itself. Workers are helper agents that
can take over parts of an approved task. This guide explains when they're worth it
and how to turn them on.

## The helpers

| Helper | What it does | Needs your opt-in? |
| :--- | :--- | :--- |
| `explore` | Searches the code and reports findings with file and line references | No, read-only |
| `verify` | Reviews finished changes independently | No, read-only |
| `implement` | Builds approved plan steps and returns proof that they work | Yes |
| `ui` | Builds interface components and styles that match your design system | Yes |
| `planner` | Drafts a plan with a heavier model | Only used when you ask for it |

The read-only helpers run whenever they save the session effort. The two building
helpers need your go-ahead.

## Turn on building helpers

Run `/use:worker` for the current task, or mention `@worker` in your message:

```text
/use:worker
/use:worker Build the approved export plan
```

That's the whole opt-in; no extra confirmation follows. It lasts until the task is
done or cancelled. Tasks that start from [`/improve`](./improve-codebase) have it
automatically.

Turning on workers never approves a plan. The plan still needs `approve r1`, and
commits still need `/commit`.

## What happens next

1. oc writes each helper a self-contained brief: the approved plan, the steps it
   owns, what it must not touch, and how to prove the work.
2. Helpers work one at a time, in plan order.
3. Each helper returns evidence: what changed, which checks ran, and their results.
4. oc checks that evidence and the diff before it accepts the step or starts the
   next one.

Helpers can't commit, push, start other helpers, or widen the scope. If something
is unclear, they stop and report back.

## When it's worth it

- **Large plans.** Each step gets a fresh, focused helper.
- **UI work.** The `ui` helper is tuned for matching an existing design system.
- **A second opinion.** `verify` runs on a different model from `implement`, so it
  doesn't share the same blind spots.

For small tasks, letting the session build directly is faster.

## Check your models first

Helpers use the models assigned to them in your config, which may differ from your
session model. Make sure you can access them; see
[Customize oc](./customize#models).
