# Agents

Every agent in oc, its default model, and what it's allowed to do. For how they
work together, see [Agents](../concepts/agents).

## Overview

| Agent | Type | Default model | Can edit? |
| :--- | :--- | :--- | :--- |
| `dev` | Primary, default | `deepseek-v4.1-flash#high` | Yes |
| `chat` | Primary | `deepseek-v4.1-flash#high` | No project access |
| `explore` | Helper | `muse-spark-1.3-contributor#high` | No |
| `verify` | Helper | `gpt-6-luna#high` | No |
| `planner` | Helper | `kimi-k3.1-pro#high` | No |
| `implement` | Helper | `deepseek-v4.1-flash#max` | Yes |
| `ui` | Helper | `gpt-6-luna#high` | Yes |

All default models use the `opencode-go` provider and come from
`opencode.sample.jsonc`. Change them in your `opencode.jsonc`; see
[Configuration](./configuration#agents). Agent files don't pin a model.

::: warning Data retention
The default `explore` model is a Muse Contributor model, which is not
zero-data-retention. Choose another model before working on private code.
:::

## Primary agents

### `dev`

Everyday project work: questions, direct edits, and every slash command. Allowed
every tool. Its limits come from the command you run and from your global
permissions, not from the agent file.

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
  the todo list, and the `caveman` skill.
- **Not allowed:** edits, shell commands, Context7, other skills, or starting
  other helpers.
- **Limit:** 25 steps per run.

### `verify`

Reviews finished changes independently and reports findings with evidence.

- **Allowed:** read files, search, web fetch, the todo list, and the `caveman` skill.
- **Not allowed:** edits, shell commands, web search, or starting other helpers.

### `planner`

Writes a plan draft with a heavier model. Used only when you ask for it.

- **Allowed:** read files, search, web search and fetch, Context7, the todo list,
  and the `caveman` skill.
- **Not allowed:** edits, shell commands, or starting other helpers.

### `implement`

Builds approved plan steps and returns proof that they work. Needs
[`/use:worker`](./commands#use-worker) or an `/improve` task.

- **Allowed:** every tool, like `dev`.
- **Not allowed:** browser tools or starting other helpers.

### `ui`

Builds components, pages, and styles that match the project's design. Needs
[`/use:worker`](./commands#use-worker) or an `/improve` task.

- **Allowed:** read, edit, search, shell commands, web search and fetch, skills,
  image generation, and the todo list.
- **Not allowed:** Context7, browser tools, or starting other helpers.

## Protected files

The read-only helpers (`explore`, `verify`, `planner`) and `ui` can never read
these files, even when asked:

- `.env` and `.env.*` (but `.env.example` is allowed);
- keys and certificates: `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.ppk`;
- SSH keys: `.ssh/*`, `id_rsa`, `id_ed25519`, `id_ecdsa`;
- credential files: `.netrc`, `.npmrc`, `.pypirc`, `.aws/credentials`;
- OpenCode configs: `opencode.json` and `opencode.jsonc`;
- `*service.json` files.

`dev`, `chat`, and `implement` follow your global permissions instead. The sample
config asks before reading most of these; see
[Configuration](./configuration#permissions).

Every helper asks before touching files outside the project folder.

## Background agents

OpenCode also runs three agents you don't talk to. Their models are set in the same
`agents` section:

| Agent | Job | Default model |
| :--- | :--- | :--- |
| `compaction` | Writes the summary when a session is [compacted](../concepts/compaction) | `deepseek-v4.1-flash#max` |
| `title` | Names new sessions | `deepseek-v4.1-flash#low` |
| `summary` | Summarizes sessions | `deepseek-v4.1-flash#low` |

## Disabled built-in agents

oc turns off OpenCode's built-in `plan`, `build`, and `general` agents. `dev`
replaces `build`, the `/plan` command replaces `plan`, and the helpers replace
`general`.

## Where agents live

Each agent is a Markdown file in `agents/`. The front matter holds the description,
type, color, and permissions; the body holds the instructions.
