# Compaction

Long sessions eventually fill the model's context window. Compaction replaces the
conversation with a structured summary so the session can keep going. This page
explains what oc keeps, what it drops, and why its rules survive.

## When it happens

OpenCode compacts a session automatically when it reaches 200,000 tokens, or earlier
on a model with a smaller window. Long sessions are the main cost, because every step
sends the whole conversation again. You can also compact at any time from the OpenCode
interface.

Approving a plan in a session above 60,000 tokens compacts it first, so building
starts without the planning conversation. The approved plan is kept word for word.

The summary records the objective, decisions, finished and active work, blockers,
the next step, and the files involved. It's written so the agent can pick the work
up from the summary alone.

## What survives

| Kept | Dropped |
| :--- | :--- |
| The agent's instructions and `AGENTS.md` | The conversation itself |
| Pinned skills (`caveman`, `ponytail`, and the current command's skills) and active workflow locks | Tool output and file contents read earlier |
| The approved plan, word for word | Skills the agent loaded on its own |
| The file paths of images you attached | The images themselves |
| The compaction summary and about 8,000 tokens of recent messages | |

The summary loses some detail, so the agent may read a file or open an image again.

## Why rules survive

Skills brought in by a command, or always on, are *pinned*: they're stored with the
session's instructions, not in the conversation. Compaction only replaces the
conversation, so pinned skills come through unchanged, and oc re-pins anything
missing afterwards.

For example, if a session compacts in the middle of a `/plan`, the next reply still
follows the plan procedure and still writes tersely.

Skills the agent loaded by itself are listed in the summary, so it can load them
again when the work needs them.

## Images

Compaction replaces an attached image with a short description. oc keeps the path of
each image you attach, so the agent can open it again when it needs the detail.

Pasted images and screenshots are copied to OpenCode's temporary folder, because the
originals can disappear within minutes. Images attached from elsewhere on disk stay
where they are. The copies last until your system cleans its temporary folder; after
that, only the plan's written visual requirements remain.

## The caveman switch

If you turned off short replies with `stop caveman`, they stay off after compaction.
The switch is stored with the session, not in the conversation. See
[the caveman switch](../reference/plugins#caveman-switch).

## Settings

Compaction is configured in `opencode.jsonc`:

```jsonc
"compaction": {
  "auto": true,
  "background": true,
  "keep": { "tokens": 8000 },
  "buffer": "20%",
},
```

`buffer: "20%"` starts compaction when 20% of the model's window is left. The
[`context-budget` plugin](../reference/plugins#context-budget) limits that window to
250,000 tokens, which gives the 200,000 trigger. `background: true` writes the summary
while the agent keeps working. See the [configuration reference](/reference/configuration) and
[OpenCode's compaction docs](https://opencode.ai/docs/compaction/).
