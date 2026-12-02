# How it works

This page gives you the big picture: the flow every change follows and the four
building blocks behind it. Each block has its own page under Concepts.

## The flow of a change

```mermaid
flowchart LR
  A["You describe a task"] --> B["oc asks questions<br/>and writes a plan"]
  B --> C{"You approve?"}
  C -- "describe changes" --> B
  C -- "approve r1" --> D["oc builds the plan<br/>in your checkout"]
  D --> E["Checks run and<br/>the diff is reviewed"]
  E --> F["oc reports<br/>what changed"]
  F --> G["You commit or open a PR<br/>when you are ready"]
```

Every step that changes something waits for you: the plan waits for `approve`, and
commits wait for `/commit` or `/pr`. Questions and planning never touch your files.

## The building blocks

### Agents

An agent is a role the model plays, with its own permissions. You talk to a
**primary agent**: `dev` for project work, or `chat` for conversation and web
research without access to your project. `dev` can hand focused jobs to
**subagents**, such as `explore` to search the code or `verify` to review a change.
See [Agents](/concepts/agents).

### Commands

A slash command starts a workflow: `/plan`, `/fix`, `/commit`, and so on. Each one
decides how much the agent may do. For example, `/ask` can only read, while
`/quick` may edit without a plan. See [Choosing a command](/guides/).

### Skills

A skill is a written procedure the agent follows, such as how to plan or how to
write a commit series. Commands load the skills they need. Two skills are always
on: `caveman` keeps replies short, and `ponytail` keeps changes small.
See [Commands and skills](/concepts/commands-and-skills).

### Plugins

Plugins are small TypeScript files that run inside OpenCode. oc uses one to keep
skills active through long sessions and one to keep replies in English. See
[Plugins](/reference/plugins).

## Where everything lives

oc lives in your global OpenCode folder, `~/.config/opencode`:

```text
~/.config/opencode/
├── agents/                 Agent roles and their permissions
├── commands/               Slash commands
├── skills/                 Procedures that commands and agents follow
├── plugins/                Small automations
├── AGENTS.md               Rules shared by every agent
├── opencode.sample.jsonc   Starting point for your own config
└── docs/                   This website
```

## Next steps

[Install oc](./install), then try [Your first task](./first-task).
