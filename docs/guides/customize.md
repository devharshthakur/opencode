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
  "implement": { "model": "opencode-go/deepseek-v4.1-flash#max" },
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

The commands `/discuss`, `/improve`, and `/fix:quick` set
`opencode-go/deepseek-v4.1-flash#max` in their command files; `/commit` and
`/commit:auto` set `opencode-go/beam-contributor#high`; `/gh` sets
`opencode-go/glm-5.3#high`. `/plan`, `/fix`, and the rest
use the model you pick with `/models`. To change one, edit the `model:` line at the
top of its file in `commands/`, or remove it to follow the session model.

Switch the model for the current session at any time with `/models`. The full list
of agents and default models is in the [configuration reference](/reference/configuration).

## Permissions

Each agent's permissions live in the front matter of its file in `agents/`. Global
rules live in `opencode.jsonc` under `permissions`. For example, the sample asks
before reading `.env` files:

```jsonc
{ "action": "read", "resource": "*.env", "effect": "ask" }
```

The effect can be `allow`, `ask`, or `deny`.

::: danger `dev` allows everything
The `dev` agent is allowed every tool, including shell commands and reads of
sensitive files. Its safety comes from the workflows, not from permissions. Tighten it in `agents/dev.md` if you need hard limits.
:::

The shipped `cli.json` also accepts every `ask` prompt automatically. To be asked
for real, see [permission prompts](../reference/configuration#permissions).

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

Two skills are on in every session:

- **caveman** keeps replies short. Start a message with `stop caveman` or
  `normal mode` to turn it off for the session, and `caveman mode` to turn it back
  on. To remove it everywhere, delete `skills/caveman`.
- **ponytail** keeps changes as small as they can be while still complete. To
  remove it, delete `skills/ponytail`.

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

`$ARGUMENTS` is replaced with whatever you type after the command. The comment on
the last line lists the skills the command needs, such as
`<!-- opencode:skill plan -->`; leave it empty for none. See
[Commands and skills](/concepts/commands-and-skills) for how that works.
