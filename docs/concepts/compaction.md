# Compaction

Long sessions eventually fill the model's context window. Compaction replaces the
conversation with a structured summary so the session can keep going. This page
explains what oc keeps, what it drops, and why its rules survive.

## When it happens

oc compacts a session when its context reaches about 180,000 tokens. You can also
compact at any time from the OpenCode interface.

The summary records the objective, decisions, finished and active work, blockers,
the next step, and the files involved. It's written so the agent can pick the work
up from the summary alone.

## What survives

| Kept | Dropped |
| :--- | :--- |
| The agent's instructions and `AGENTS.md` | The conversation itself |
| Pinned skills: `caveman`, `ponytail`, and the current command's skills | Tool output and file contents read earlier |
| The compaction summary | Skills the agent loaded on its own |

oc keeps none of the recent conversation next to the summary, so a compacted
session starts small. That's a deliberate trade: cheaper requests, at the cost of
exact recent wording.

## Why rules survive

Skills brought in by a command, or always on, are *pinned*: they're stored with the
session's instructions, not in the conversation. Compaction only replaces the
conversation, so pinned skills come through unchanged, and oc re-pins anything
missing afterwards.

For example, if a session compacts in the middle of a `/plan`, the next reply still
follows the plan procedure and still writes tersely.

Skills the agent loaded by itself are listed in the summary, so it can load them
again when the work needs them.

## The caveman switch

If you turned off short replies with `stop caveman`, they stay off after compaction.
The switch is stored with the session, not in the conversation. See
[the caveman switch](../reference/plugins#caveman-switch).

## Settings

Compaction is configured in `opencode.jsonc`:

```jsonc
"compaction": { "auto": false, "background": false, "keep": { "tokens": 0 } },
```

OpenCode's own automatic compaction is off, because oc triggers it at 180,000
tokens instead. `keep.tokens: 0` means no recent conversation is kept next to the
summary. See the [configuration reference](/reference/configuration) and
[OpenCode's compaction docs](https://opencode.ai/docs/compaction/).
