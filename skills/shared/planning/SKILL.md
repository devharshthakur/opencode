---
name: Shared planning procedure
description: "Discovery boundaries, clarification rounds, and approval-ready plan format shared by planning commands."
metadata:
  opencode/autoinvoke: false
---

# Shared planning procedure

Used by `/plan` and `/setup`. Stay in the current agent and model. The user may
ask for the optional `planner` subagent: send it a bounded brief
([agent-handoff](../agent-handoff/SKILL.md)), then ask its open questions yourself.
Delegate to `explore` when it avoids substantial reading in the parent, or to
`auditor` for large multi-area read-only discovery sweeps.

Load `opencode` before relying on OpenCode V2 behavior; plan reload behavior and
fresh-session validation for OpenCode changes. Load `writing-for-agents` when
designing changes to agent instructions, commands, or skills.

## Design input

If the task names a design file (for example `docs/design/<slug>.md`) or a
`/discuss` revision `d<N>`, read it. Treat its decisions as settled; reopen one
only with new evidence. A design grants no implementation authority.

## Before approval

Inspect with native tools and bounded shell commands; inspect unfamiliar commands
before running them. No repository writes, installs, checkout-writing builds or
tests, Git mutations (including fetch and isolation), external mutations, or
implementation dispatch.

Reversible task-owned local services or containers are allowed when needed for
discovery under [Resources](../workflow/SKILL.md#resources): disposable storage outside
the checkout, read-only repository mounts, local-only listeners, no persistent
storage. Ask before privileged containers, host-wide impact, persistent storage, or
unclear side effects. `/ask`, `auditor`, and `explore` keep stricter limits.

## Clarification rounds

Goal: no ambiguity about what the user wants before drafting. Discover facts
first (code, docs, config, Git state); never ask what can be found. Then ask about
everything still open that could change scope, behavior, design, acceptance, edge
cases, risk, preservation, or authority, including purpose, constraints, naming,
compatibility, and "done" criteria. Do not assume a default for a choice the user owns.

Batch independent questions per round under the question style in the `dev` agent
prompt. Run further rounds until none remain; ask a prerequisite first only if its
answer changes which questions apply. Treat prior answers and command-fixed limits
as settled. Record explicit delegation ("you decide") and the chosen result. Do not
draft an approval-ready plan while a material choice is unanswered.

## Approval plan

Revisions start at 1. Omit Risks when none are material. Each step has a stable ID
and an observable outcome. Keep evidence in conversation, not a tracking file.

```markdown
## Plan: <stable title>
Revision: r<N>

**Goal and scope:** <outcome, boundaries, exclusions>
**Decisions:** <confirmed choices and material tradeoffs>
**Steps:**
- [ ] T1 <observable outcome>

**Validation:** <acceptance checks and known limits>
**Execution:** <checkout, local base, mode, preservation, operation limits>
**Risks:** <material risks and rollback if relevant>

<gate block>
```

End with the [plan gate](../workflow/SKILL.md#plan-gates) and stop. After approval,
follow [Execute](../workflow/SKILL.md#execute): direct in the current session by
default. Preserve the exact approved revision and scope. Local approval does not
authorize staging, commits, or publishing.
