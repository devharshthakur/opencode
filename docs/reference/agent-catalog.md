# Agents

Every agent in oc, its default model, and what it's allowed to do. For how they
work together, see [Agents](../concepts/agents).

## Overview

| Agent | Type | Default model | Can edit? |
| :--- | :--- | :--- | :--- |
| `dev` | Primary, default | `deepseek-v4.1-flash#high` | Yes |
| `chat` | Primary | `deepseek-v4.1-flash#high` | No project access |
| `explore` | Helper | `beam-contributor#max` | No |
| `verify` | Helper | `gpt-6-luna#high` | No |
| `planner` | Helper | `kimi-k3.1-pro#high` | No |
| `implement` | Helper | `subq-savant-1.4-free#max` | Yes |
| `ui` | Helper | `gpt-6-luna#high` | Yes |

All default models use the `opencode-go` provider and come from
`opencode.sample.jsonc`. Change them in your `opencode.jsonc`; see
[Configuration](./configuration#agents). Agent files don't pin a model.

::: warning Data retention
The default `explore` model is a Contributor model, which is not
zero-data-retention. Choose another model before working on private code.
:::

## Primary agents

### `dev`

Everyday project work: questions, direct edits, and every slash command. `agents/dev.md`
defines no permission override, so `dev` inherits global `permissions` and `policies`.
Read-only and planning commands (`/ask`, `/discuss`, `/plan`, `/improve`, `/setup`,
`/create:skill`, `/fix`) add session-level workflow locks via `skill-attach`.

### `chat`

Conversation and web research with no access to your project. Everything is denied
except:

- web search and web fetch;
- Context7 documentation lookups;
- loading skills, asking questions, and the todo list;
- the `execute` tool (Code Mode).

## Helpers

Helpers run in their own session when `dev` hands them a job. They can't see your
conversation; they get a written brief and report back.

### `explore`

Finds implementations, callers, and tests, and answers with `path:line` references.

- **Allowed:** read files, search file names and contents, web search and fetch,
  and the todo list (`caveman` is pinned automatically by `skill-attach`).
- **Not allowed:** edits, shell commands, Context7, loading skills via the `skill`
  tool, or starting other helpers.
- **Limit:** 25 steps per run.

### `verify`

Reviews finished changes independently and reports findings with evidence.

- **Allowed:** read files, search, web fetch, and the todo list (`caveman` is
  pinned automatically by `skill-attach`).
- **Not allowed:** edits, shell commands, web search, loading skills via the
  `skill` tool, or starting other helpers.
- **Limit:** 30 steps per run.

### `planner`

Writes a plan draft with a heavier model. Used only when you ask for it.

- **Allowed:** read files, search, web search and fetch, `execute` (Code Mode)
  for Context7 lookups, and the todo list (`caveman` is pinned automatically by
  `skill-attach`).
- **Not allowed:** edits, shell commands, mutating Code Mode tools (guarded by
  `skill-attach`), loading skills via the `skill` tool, or starting other helpers.
- **Limit:** 25 steps per run.

### `implement`

Builds approved plan steps and returns proof that they work. Needs
[`/use:worker`](./commands#use-worker) or an `/improve` task.

- **Allowed:** project read, edit, search, shell commands, web search and fetch,
  skills, `execute` (Code Mode) for Context7 lookups, and the todo list
  (`workflow` is pinned automatically by `skill-attach`).
- **Not allowed:** `question`, browser tools (`browser`, `browse_*`,
  `chrome-devtools_*`), automation or unallowed MCP tools, starting other helpers,
  or reading [protected files](#protected-files).

### `ui`

Builds components, pages, and styles that match the project's design. Needs
[`/use:worker`](./commands#use-worker) or an `/improve` task.

- **Allowed:** read, edit, search, shell commands, web search and fetch, skills,
  `execute` (Code Mode) for Context7 lookups, image generation, and the todo list
  (`workflow` is pinned automatically by `skill-attach`).
- **Not allowed:** `question`, browser tools, automation or unallowed MCP tools,
  or starting other helpers.

## Protected files

Global `policies` (`tool.use`) hard-deny reading sensitive files and force-pushing
across every agent, including `dev`:

- `.env` and `.env.*` (`.env.example` is allowed);
- keys and certificates: `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.ppk`;
- SSH keys: `.ssh/*`, `*id_rsa*`, `*id_ed25519*`, `*id_ecdsa*`;
- credential files: `.netrc`, `.npmrc`, `.pypirc`, `.aws/credentials*`;
- `*service.json` files;
- `git push` with `--force` or `-f`.

All five helpers (`explore`, `verify`, `planner`, `implement`, `ui`) also deny those
secret reads plus OpenCode configs (`opencode.json*`) in their agent front matter.
`opencode.json*` stays subagent-only so `dev` can still edit OpenCode configuration.
See [Configuration](./configuration#policies).

Every helper asks before touching files outside the project folder, except global
skill directories and system temp directories.

## Background agents

OpenCode also runs three agents you don't talk to. Their models are set in the same
`agents` section:

| Agent | Job | Default model |
| :--- | :--- | :--- |
| `compaction` | Writes the summary when a session is [compacted](../concepts/compaction) | `deepseek-v4.1-flash#max` |
| `title` | Names new sessions | `subq-savant-1.4-free#max` |
| `summary` | Summarizes sessions | `subq-savant-1.4-free#max` |

## Disabled built-in agents

oc turns off OpenCode's built-in `plan`, `build`, and `general` agents. `dev`
replaces `build`, the `/plan` command replaces `plan`, and the helpers replace
`general`.

## Where agents live

Each agent is a Markdown file in `agents/`. The front matter holds the description,
type, color, and permissions; the body holds the instructions.
