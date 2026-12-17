# Agents

Every agent in oc, its default model, and what it's allowed to do. For how they
work together, see [Agents](../concepts/agents).

## Overview

| Agent | Type | Default model | Can edit? |
| :--- | :--- | :--- | :--- |
| `dev` | Primary, default | `deepseek-v4.1-flash#high` | Yes |
| `chat` | Primary | `deepseek-v4.1-flash#high` | No project access |
| `explore` | Helper (leaf) | `beam-contributor#max` | No |
| `auditor` | Helper (coordinator) | `deepseek-v4.1-flash#max` | No |
| `verify` | Helper | `gpt-6-luna#high` | No |
| `planner` | Helper | `kimi-k3.1-pro#high` | No |
| `lead` | Helper (coordinator) | `deepseek-v4.1-flash#high` | No (delegates to `implement`/`ui`) |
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

Strict read-only leaf that finds implementations, callers, and tests, and answers
with `path:line` references.

- **Allowed:** read files, search file names and contents, web search and fetch,
  and the todo list (`caveman` is pinned automatically by `skill-attach`).
- **Not allowed:** edits, shell commands, Context7, loading skills via the `skill`
  tool, or starting other helpers.
- **Limit:** 25 steps per run.

### `auditor`

Read-only discovery and audit coordinator used by `/improve :standard`/`:deep` and
large multi-area sweeps in `/plan`, `/discuss`, and `/ask`.

- **Allowed:** read files, search, web search and fetch, `execute` (Code Mode) for
  Context7 lookups, the todo list, and dispatching parallel `explore` children
  (`caveman` and `agent-handoff` are pinned automatically by `skill-attach`).
- **Not allowed:** edits, shell commands, mutating Code Mode tools (guarded by
  `skill-attach`), loading skills via the `skill` tool, or starting non-`explore`
  helpers.
- **Limit:** 35 steps per run.

### `verify`

Reviews finished changes independently and reports findings with evidence.

- **Allowed:** read files, search, web fetch, the todo list, and bounded `explore`
  lookups when running at depth 1 (`caveman` is pinned automatically by
  `skill-attach`).
- **Not allowed:** edits, shell commands, web search, loading skills via the
  `skill` tool, or starting non-`explore` helpers (at depth 2 under `lead`,
  inspects directly).
- **Limit:** 30 steps per run.

### `planner`

Writes a plan draft with a heavier model. Used only when you ask for it.

- **Allowed:** read files, search, web search and fetch, `execute` (Code Mode)
  for Context7 lookups, the todo list, and bounded `explore` lookups (`caveman`
  is pinned automatically by `skill-attach`).
- **Not allowed:** edits, shell commands, mutating Code Mode tools (guarded by
  `skill-attach`), loading skills via the `skill` tool, or starting non-`explore`
  helpers.
- **Limit:** 25 steps per run.

### `lead`

Coordinates approved multi-Todo (2+) or mixed `implement`/`ui` plans using depth-2
subagents. Needs [`/use:worker`](./commands#use-worker) or an `/improve` task, and
is denied under workflow locks (`ask`, `discuss`, `plan`, `fix`).

- **Allowed:** read files, search, shell commands (for read-only Git preflight,
  diffs, and validation checks), web search and fetch, skills, `execute` (Code
  Mode) for Context7 lookups, the todo list, and dispatching `explore`,
  `implement`, `ui`, and `verify` (`caveman`, `workflow`, and `agent-handoff` are
  pinned automatically by `skill-attach`).
- **Not allowed:** `edit` (delegates all source edits to `implement`/`ui`),
  `question`, browser tools, automation or cross-session/unallowed MCP tools,
  starting `lead`/`planner`/`auditor`, or reading
  [protected files](#protected-files).

### `implement`

Builds approved plan steps and returns proof that they work. Needs
[`/use:worker`](./commands#use-worker) or an `/improve` task.

- **Allowed:** project read, edit, search, shell commands, web search and fetch,
  skills, `execute` (Code Mode) for Context7 lookups, the todo list, and bounded
  `explore` lookups when running at depth 1 (`caveman`, `ponytail`, and `workflow`
  are pinned automatically by `skill-attach`).
- **Not allowed:** `question`, browser tools (`browser`, `browse_*`,
  `chrome-devtools_*`), automation or cross-session/unallowed MCP tools, starting
  non-`explore` helpers, or reading [protected files](#protected-files).

### `ui`

Builds components, pages, and styles that match the project's design. Needs
[`/use:worker`](./commands#use-worker) or an `/improve` task.

- **Allowed:** read, edit, search, shell commands, web search and fetch, skills,
  `execute` (Code Mode) for Context7 lookups, image generation, the todo list, and
  bounded `explore` lookups when running at depth 1 (`caveman`, `ponytail`, and
  `workflow` are pinned automatically by `skill-attach`).
- **Not allowed:** `question`, browser tools, automation or cross-session/unallowed
  MCP tools, or starting non-`explore` helpers.

## Protected files

Global `policies` (`tool.use`) hard-deny reading sensitive files and force-pushing
across every agent, including `dev`:

- `.env` and `.env.*` (`.env.example` is allowed);
- keys and certificates: `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.ppk`;
- SSH keys: `.ssh/*`, `*id_rsa*`, `*id_ed25519*`, `*id_ecdsa*`;
- credential files: `.netrc`, `.npmrc`, `.pypirc`, `.aws/credentials*`;
- `*service.json` files;
- `git push` with `--force` or `-f`.

All seven helpers (`explore`, `auditor`, `verify`, `planner`, `lead`, `implement`,
`ui`) also deny those secret reads plus OpenCode configs (`opencode.json*`) in
their agent front matter.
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
