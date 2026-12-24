# Customize oc

oc is plain files in `~/.config/opencode`, so you can change anything. This guide
covers the common changes: models, permissions, MCP servers, and your own commands
and skills.

OpenCode reloads config, agents, commands, skills, and plugins when you save them.
Run `/reload` if something looks stale. You don't need to restart.

## Models

Each agent's model is set in `opencode.jsonc` under `agents`:

```jsonc
"agents": {
  "dev":       { "model": "opencode-go/deepseek-v4.1-flash#high" },
  "implement": { "model": "opencode-go/subq-savant-1.4-free#max" },
  "verify":    { "model": "opencode-go/gpt-6-luna#high" },
}
```

The suffix after `#` is the reasoning level: `low`, `high`, or `max`. Higher means
slower and more thorough.

Some advice for choosing models:

- `dev` and `chat` handle most conversation; a fast model with `high` reasoning works well.
- `implement` writes code; give it a strong coding model.
- `verify` reviews `implement`'s work; a different model family catches more.
- `title` and `summary` are background jobs; the cheapest model with `low` is fine.

Every command uses the model you pick with `/models`; command files don't set
their own model. Helper agents use the models assigned to them under `agents` in
`opencode.jsonc`.

Switch the model for the current session at any time with `/models`. The full list
of agents and default models is in the [configuration reference](/reference/configuration).

## Permissions

Each agent's permissions live in the front matter of its file in `agents/`. Global
rules live in `opencode.jsonc` under `permissions`. For example, the sample asks
before reading `.env` files:

```jsonc
{ "action": "read", "resource": "*.env", "effect": "ask" }
```

The effect can be `allow`, `ask`, or `deny`. `dev` has no permission override in
`agents/dev.md`, so it inherits global `permissions` and `policies`. Global
`policies` hard-deny reading `.env`/key/SSH/credential/`*service.json` files (except
`*.env.example`) and force-pushing across every agent, and the shipped `cli.json`
prompts on `ask` rules (`"permissions": "prompt"`). Read-only and planning commands
also lock `dev` via `skill-attach`; see
[Policies](../reference/configuration#policies) and
[Workflow locks](../reference/plugins#workflow-locks).

## MCP servers

The sample lists several MCP servers. Only Context7 is enabled. To turn one on, set
`"disabled": false` and provide any key it needs through an environment variable:

```jsonc
"github": {
  "type": "remote",
  "url": "https://api.githubcopilot.com/mcp/",
  "disabled": false,
  "headers": { "Authorization": "Bearer {env:GITHUB_MCP_TOKEN}" },
},
```

Use `{env:NAME}` references rather than pasting keys into tracked files.

## Reply style

Every agent writes in plain language, following the principles of
[ISO 24495-1:2023](https://www.iso.org/standard/78907.html): readers get what they
need, find it, understand it, and can use it. To change the style, edit the
**Plain language** section of `AGENTS.md`.

## Change size

The **ponytail** skill keeps changes as small as they can be while still complete.
It is on for agents that edit files. To remove it, delete `skills/ponytail`.

## Adapt a setup guide: `/setup`

```text
/setup https://example.com/docs/getting-started
```

Give `/setup` a documentation page, a pasted guide, or a setup skill. oc reads it,
checks it against your project's existing tools and versions, flags conflicts, and
writes a plan. Nothing is installed until you approve.

## Create a skill: `/create:skill`

```text
/create:skill A checklist for reviewing database migrations
```

oc asks questions, proposes a design, and creates the skill only after you confirm.
By default it goes in the current project's `.opencode/skills/` folder. Ask for the
global folder if you want it everywhere.

## Add your own command

Create a Markdown file in `commands/`. The file name becomes the command name, so
`commands/review.md` becomes `/review`:

```md
---
description: Review the current diff for bugs
---

Review the uncommitted changes for bugs and risky patterns. Don't edit anything.

$ARGUMENTS
<!-- opencode:skill -->
```

`$ARGUMENTS` is replaced with whatever you type after the command. The trailing
comment lists the skills the command needs, such as `<!-- opencode:skill planning gate -->`;
leave it empty for none. You can also append
`<!-- opencode:lock ask|discuss|plan|fix|keep -->` to enforce a workflow lock. See
[Commands and skills](/concepts/commands-and-skills) and
[Plugins](/reference/plugins#workflow-locks) for how markers work.
