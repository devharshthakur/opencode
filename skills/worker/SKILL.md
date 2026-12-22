---
name: worker
description: Worker authority and dispatch rules, activated by explicit invocation
metadata:
  opencode/autoinvoke: false
---

# Workers

## Authority

The single definition of worker authority. Read-only `explore`, `auditor`, and
`verify` need no opt-in. Implementation workers (`implement`, `ui`, `lead`) are
allowed only when:

- the user invokes `/use:worker` or `@worker` for the identified task (no separate
  confirmation); or
- the task originates from `/improve`, including nested planning or fixing.

No command or workflow may load this skill to grant itself authority. Record the
authority source and task boundary. It covers every worker and continuation the task
needs and ends at task completion or cancellation; unrelated tasks start direct. It
never replaces plan approval, expands scope, adds operations, or overrides
direct-only instructions, isolation, validation, or delivery gates. Never change the
parent model, override configured worker models, or add fallbacks.

## Start

1. Identify the task, outcome, checkout, existing plan/revision, approval, and
   execution ownership; ask for a task if none is identifiable. Reconcile running,
   completed, or uncertain worker state before dispatching.
2. Follow the originating command's planning and approval gates. If no sufficient
   approved plan exists, load `planning` and `gate`, prepare one without implementing,
   and state that worker authority is already active. The user sees only the concise plan.
3. Once the exact plan is approved, write the brief with
   [`agent-handoff`](../shared/agent-handoff/SKILL.md) and dispatch.

## Dispatch

Route multi-Todo plans (2+ Todos) or mixed `implement`/`ui` plans to `lead` with the
lead template; dispatch single-Todo plans directly to `implement` (or `ui` for UI
work) with the implementation template.

Direct `implement`/`ui` dispatch runs sequentially by default; for one worker per
Todo, validate prior proof and diff before the next, with T1 preparing approved
isolation and later Todos reusing it. Each agent's own prompt defines its depth and
delegation limits.

The brief carries approval text, revision, assigned Todos (snapshot, stable IDs,
plan order), the approved plan, boundaries, isolation/base, preservation, acceptance,
validation, triggered skills, and the authority source. Branch mode allows branch
creation only; worktree mode allows branch and worktree creation (`plan/` or `fix/`
names). Neither allows staging, commits, push, or PRs. The `/fix` diagnostic copy is
not implementation isolation.

Never duplicate running or completed work. Denied dispatch is a blocker, not a reason
to switch mode silently. Assess returned evidence and cleanup before updating the
parent's Todo list; a successful tool return is not proof.
