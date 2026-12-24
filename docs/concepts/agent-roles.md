# Agents

An agent is a role the model plays: a set of instructions plus a set of permissions.
oc has two agents you talk to directly and seven helpers organized in a two-level
(depth-2) hierarchy. This page explains how they fit together.

## The two you talk to

**`dev`** is the default. It handles project questions, direct edits, and every
slash command. It inherits global permissions and policies rather than overriding
them with a wildcard allow. Workflow commands also enforce session locks through
`skill-attach`: `/ask` blocks edits and shell, `/discuss` limits edits to
`docs/design/<slug>.md`, `/plan` blocks edits until approval, and `/fix` blocks
edits inside the original checkout until approval.

**`chat`** is for conversation and research. It can search and read the web, but it
has no access to your project: no file reads, no shell, no edits.

Switch between them with <kbd>Shift</kbd>+<kbd>Tab</kbd>, or pick one from the agent list.

## The helpers

`dev` can hand focused jobs to helpers (*subagents*), and depth-1 specialists and
coordinators can fan out bounded depth-2 children (`explore` stays a strict leaf).
Your session keeps the decisions: it checks returned evidence before accepting
anything.

```mermaid
flowchart TB
  You(["You"]) --> dev["dev"]
  dev -- "quick search" --> explore["explore<br/>read-only leaf"]
  dev -- "/improve & large sweeps" --> auditor["auditor<br/>read-only"]
  dev -- "review a change" --> verify["verify<br/>read-only"]
  dev -- "draft a plan (on request)" --> planner["planner<br/>read-only"]
  dev -- "multi-step build<br/>(with /use:worker)" --> lead["lead<br/>coordinator, no edit"]
  dev -- "single-step build<br/>(with /use:worker)" --> implement["implement"]
  dev -- "single-step UI<br/>(with /use:worker)" --> ui["ui"]

  auditor -- "parallel sweeps" --> explore
  planner -- "bounded lookups" --> explore
  verify -- "depth-1 lookups" --> explore
  implement -- "depth-1 lookups" --> explore
  ui -- "depth-1 lookups" --> explore
  lead -- "depth-2 orchestration" --> explore
  lead --> implement
  lead --> ui
  lead --> verify
```

| Helper | Job |
| :--- | :--- |
| `explore` | Strict leaf: finds implementations, callers, and tests with file and line references. |
| `auditor` | Read-only coordinator: fans out parallel `explore` sweeps for `/improve :standard`/`:deep` and large discovery tasks, then vets evidence. |
| `verify` | Reviews finished changes independently from whoever built them (can dispatch bounded `explore` lookups at depth 1). |
| `planner` | Writes a plan draft with a heavier model on request (can dispatch bounded `explore` lookups). |
| `lead` | Coordinates approved multi-step or mixed `implement`/`ui` plans at depth 2 without editing files directly. |
| `implement` | Builds approved plan steps and returns proof that they work. |
| `ui` | Builds components, pages, and styles that match your existing design. |

The read-only helpers (`explore`, `auditor`, `verify`, `planner`) can't edit files
or run shell commands. `lead`, `implement`, and `ui` need your opt-in with
`/use:worker`, or a task starting from `/improve`. See
[Use workers](/guides/use-workers).

## Agents and models are separate

Choosing an agent doesn't choose a model. Your session uses the model you pick with
`/models`. Each helper uses the model assigned to it in your config, so a review can
run on a different model from the one that wrote the code. See
[Customize oc](/guides/customize#models).

## Rules every agent follows

All agents share a short rule set in `AGENTS.md`. Among other things, they:

- write in plain language, with the answer or result first;
- keep existing work and stop when it's unclear who owns a change;
- check current official documentation before relying on a library or tool;
- never create branches, commits, or pull requests without explicit permission;
- report what actually happened, including checks that failed or didn't run.

## Learn more

- [Agent reference](/reference/agents): every agent's permissions and default model.
