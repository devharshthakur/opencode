# Agents

An agent is a role the model plays: a set of instructions plus a set of permissions.
oc has two agents you talk to directly and five helpers that do focused jobs. This
page explains how they fit together.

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

`dev` can hand a focused job to a helper (a *subagent*). The helper works in its own
session with its own model and permissions, then reports back. Your session keeps
the decisions: it checks the helper's evidence before accepting anything.

```mermaid
flowchart TB
  You(["You"]) --> dev["dev"]
  dev -- "search the code" --> explore["explore<br/>read-only"]
  dev -- "review a change" --> verify["verify<br/>read-only"]
  dev -- "draft a plan (on request)" --> planner["planner<br/>read-only"]
  dev -- "build approved steps<br/>(with /use:worker)" --> implement["implement"]
  dev -- "build approved UI<br/>(with /use:worker)" --> ui["ui"]
```

| Helper | Job |
| :--- | :--- |
| `explore` | Find where something is implemented, who calls it, and which tests cover it. Answers with file and line references. |
| `verify` | Review finished changes against the plan, independently from whoever built them. |
| `planner` | Write a plan draft with a heavier model. Used only when you ask for it. |
| `implement` | Build approved plan steps and return proof that they work. |
| `ui` | Build components, pages, and styles that match your existing design. |

The read-only helpers can't edit files or run commands. `implement` and `ui` can,
but only after you opt in with `/use:worker`, or during an `/improve` task. See
[Use workers](/guides/use-workers).

## Agents and models are separate

Choosing an agent doesn't choose a model. Your session uses the model you pick with
`/models`. Each helper uses the model assigned to it in your config, so a review can
run on a different model from the one that wrote the code. See
[Customize oc](/guides/customize#models).

## Rules every agent follows

All agents share a short rule set in `AGENTS.md`. Among other things, they:

- keep existing work and stop when it's unclear who owns a change;
- check current official documentation before relying on a library or tool;
- never create branches, commits, or pull requests without explicit permission;
- report what actually happened, including checks that failed or didn't run.

## Learn more

- [Agent reference](/reference/agents): every agent's permissions and default model.
