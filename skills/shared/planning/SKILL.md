---
name: Planning
description: "Discovery boundaries, clarification rounds, and approval-ready plan format shared by planning commands."
metadata:
  opencode/autoinvoke: false
---

# Planning

Used by `/plan`, `/setup`, and `/improve`. Request the task if missing. Use the checkout mode and base named by the command; the default
base is local `HEAD`, verified after approval, never fetched.

Inspect relevant instructions, code, configuration, and tests. Compare viable
approaches and recommend the best supported one. Delegate to `explore` when it avoids
substantial reading in the parent, or to `auditor` for large multi-area sweeps. The
user may ask for the optional `planner` subagent: send it a bounded brief
([agent-handoff](../agent-handoff/SKILL.md)), then ask its open questions yourself.

Load `opencode` before relying on OpenCode V2 behavior; plan reload behavior and
fresh-session validation for OpenCode changes. Load `writing-for-agents` when
designing changes to agent instructions, commands, or skills.

If the task names a design file (for example `docs/design/<slug>.md`) or a `/discuss`
revision `d<N>`, read it. Treat its decisions as settled; reopen one only with new
evidence. A design grants no implementation authority.

## Before approval

Inspect with native tools and bounded shell commands; inspect unfamiliar commands
before running them. No repository writes, installs, checkout-writing builds or
tests, Git mutations (including fetch and isolation), external mutations, or
implementation dispatch.

Resolve reliance on dirty original-checkout work before approval; never assume it
follows isolation or copy dirty files or credentials automatically.

Reversible task-owned local services or containers are allowed when needed for
discovery: load `workflow` and follow [Resources](../workflow/SKILL.md#resources), with
disposable storage outside the checkout, read-only repository mounts, and local-only
listeners. Ask before privileged containers, host-wide impact, persistent storage, or
unclear side effects.

## Clarification rounds

Goal: no ambiguity about what the user wants before drafting. Discover facts
first; never ask what can be found. Then ask about everything still open that could
change scope, behavior, design, acceptance, risk, or authority, including purpose,
constraints, naming, compatibility, and "done" criteria. Do not assume a default for
a choice the user owns.

Batch independent questions per round under the question style in the `dev` agent
prompt. Run further rounds until none remain; ask a prerequisite first only if its
answer changes which questions apply. Treat prior answers and command-fixed limits
as settled. Record explicit delegation ("you decide") and the chosen result. Do not
draft an approval-ready plan while a material choice is unanswered.

## Approval plan

Revisions start at 1. Omit Risks when none are material. Each step has a stable ID
and an observable outcome. Execution may start from a compacted session that has only
this plan, so it must stand alone.

```markdown
## Plan: <stable title>
Revision: r<N>

**Goal and scope:** <outcome, boundaries, exclusions>
**Decisions:** <confirmed choices and material tradeoffs>
**Key evidence:** <`path:line` facts, API details, and commands the steps depend on>
**Visual requirements:** <only with attached images: layout, states, copy, colors, and each image's path from `session-images`>
**Steps:**
- [ ] T1 <observable outcome>

**Validation:** <acceptance checks and known limits>
**Execution:** <checkout, local base, mode, preservation, operation limits>
**Risks:** <material risks and rollback if relevant>

<gate block>
```

End with the [plan gate](../gate/SKILL.md#plan-gates) and stop. After approval, follow
[Execute](../workflow/SKILL.md#execute). Local approval does not authorize staging,
commits, or publishing.
