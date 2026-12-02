# Agents

OpenCode has two primary agents and five specialist subagents. Agent selection and
model selection are independent; commands preserve the current session model.

## Primary agents

| Agent | Purpose | Access |
| :--- | :--- | :--- |
| `dev` | Everyday project questions, direct development, and command workflows | Allow-all; configured permissions still apply |
| `chat` | General conversation and external research | No project tools; web, skills, questions, and todos only |

Switch between `dev` and `chat` with <kbd>Shift</kbd> + <kbd>Tab</kbd>. `dev` is the
default. Use `chat` when you want conversation without project inspection or shell
access.

## Workers

Workers are subagents, not session modes. They run on their configured models, which
may differ from the session model.

| Worker | Purpose | Access |
| :--- | :--- | :--- |
| `explore` | Bounded read-only discovery of implementation, callers, and tests | Read-only; no shell, edits, or secret-bearing config |
| `implement` | Execute an approved implementation handoff and return validation evidence | Scoped edits and checks; no recursion, browser, or delegation |
| `ui` | Build UI components, pages, and styles that match existing conventions | Read, edit, shell, web, skills, image generation; sensitive files denied |
| `verify` | Independently review actual approved changes | Read-only; no shell, edits, tests, or delegation |
| `planner` | Optional heavy-model planning draft; used only on request | Read-only; no shell, edits, questions, or delegation |

`explore` and `verify` report evidence but do not change files. Each subagent's
result format is in its own agent file, so it starts work without loading a skill;
`explore` is capped at 25 steps. `implement` returns a
self-contained result for the parent to accept. `ui` follows existing design
conventions and handles visual implementation.

## Model assignments

Models are assigned in `opencode.jsonc` under `agents.<id>.model`; no agent file
pins one. `/plan`, `/fix`, `/improve`, and `/discuss` pin
`opencode-go/deepseek-v4.1-flash#max` in their command `model` field, which overrides
the session model for those commands. The tracked template is `opencode.sample.jsonc`.

| Agent | Model |
| :--- | :--- |
| `dev`, `chat` | `opencode-go/deepseek-v4.1-flash#high` |
| `implement`, `compaction` | `opencode-go/deepseek-v4.1-flash#max` |
| `title`, `summary` | `opencode-go/deepseek-v4.1-flash#low` |
| `verify`, `ui` | `opencode-go/gpt-6-luna#high` |
| `planner` | `opencode-go/kimi-k3.1-pro#high` |
| `explore` | `opencode-go/muse-spark-1.3-contributor#high` |

Use `/models` to choose the session model. Edit the config entries if you cannot
access these models. `verify` uses a different model family from `implement` so the
review does not share its blind spots.

> [!NOTE]
> The configured Muse Contributor model is not zero-data-retention. Prompts and
> completions may be used for training. Choose a compatible model before sharing
> sensitive code.

## Permission profiles

The checked-in permission lists are the source of truth. The main differences:

| Agent | Shell | Edits | Delegation | Sensitive files |
| :--- | :--- | :--- | :--- | :--- |
| `dev` | Allow-all | Allow-all | Workers per policy | Allow-all |
| `chat` | Denied | Denied | Denied | Denied |
| `explore` | Denied | Denied | Denied | Denied |
| `implement` | Allowed within task | Allowed within task | Denied | Config defaults |
| `ui` | Allowed | Allowed | Denied | Common secrets denied |
| `verify` | Denied | Denied | Denied | Common secrets denied |

Permission checks supplement, but do not replace, approval and ownership rules.
Static configuration does not prove live runtime behavior.

## Choosing an agent

| Situation | Agent |
| :--- | :--- |
| General conversation or web research | `chat` |
| Project work, commands, or direct execution | `dev` |
| Need bounded discovery before deciding | `explore` |
| Have an approved implementation brief | `implement` |
| Have an approved UI task | `ui` |
| Need a read-only independent review | `verify` |

See the agent definitions under
[`agents/`](https://github.com/devharshthakur/opencode/tree/main/agents) for the
complete permission lists.
