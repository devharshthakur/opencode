# Use workers

By default, your session does all the work itself. Workers are helper agents that
can take over parts of an approved task. This guide explains when they're worth it
and how to turn them on.

## The helpers

| Helper | What it does | Needs your opt-in? |
| :--- | :--- | :--- |
| `explore` | Strict leaf: searches code and reports findings with file and line references | No, read-only |
| `auditor` | Coordinates parallel depth-2 `explore` sweeps for `/improve` and large discovery tasks | No, read-only |
| `verify` | Reviews finished changes independently (can use depth-2 `explore` at depth 1) | No, read-only |
| `lead` | Coordinates multi-step or mixed `implement`/`ui` approved plans via depth-2 helpers | Yes |
| `implement` | Builds approved plan steps and returns proof that they work | Yes |
| `ui` | Builds interface components and styles that match your design system | Yes |
| `planner` | Drafts a plan with a heavier model (can use depth-2 `explore`) | Only used when you ask for it |

The read-only helpers run whenever they save the session effort. The building
helpers (`lead`, `implement`, `ui`) need your go-ahead.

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

1. oc writes a self-contained brief: the approved plan, the steps assigned, what
   must not be touched, and how to prove the work.
2. For single-Todo plans, oc dispatches `implement` or `ui` directly. For
   multi-Todo (2+) or mixed `implement`/`ui` plans, oc dispatches `lead`, which
   orchestrates depth-2 `explore`, `implement`, `ui`, and independent `verify`
   (with at most 2 bounded in-scope fix-and-reverify cycles) without editing files
   directly.
3. Each helper returns evidence: what changed, which checks ran, and their results.
4. oc checks that evidence and the diff before it accepts the result.

Helpers can't commit, push, widen the scope, or exceed OpenCode's depth-2 nesting
limit (depth-1 specialists can dispatch read-only `explore`, and only `lead` can
orchestrate depth-2 `implement`/`ui`/`verify`). If something is unclear, they stop
and report back.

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
