# Plugins

oc ships two small plugins in `plugins/`. OpenCode loads them automatically; the
only dependency is `@opencode/plugin`, pinned in `package.json`.

## `skill-attach`

Keeps the right skills active for the whole session, including after
[compaction](../concepts/compaction).

### Pinning

A pinned skill is stored in the session's instructions, under the key
`skill.<id>`, rather than in the conversation. The plugin:

1. pins `caveman` and `ponytail` on the session's first message;
2. reads the marker on a command's last line and pins those skills, replacing the
   previous command's skills;
3. clears the previous command's skills when the marker is empty;
4. re-pins any missing always-on skills after every compaction.

The marker looks like this:

```md
<!-- opencode:skill plan workflow -->
```

Skill IDs are separated by spaces. A marker lists every skill the command always
needs, including shared ones such as `workflow`. The marker is removed from the
message before the model sees it. Plain messages without a marker keep the current
skills.

Each entry is laid out like the `skill` tool's output, so the agent never has to
load a pinned skill again:

1. a note that the skill is already loaded;
2. the skill body, without frontmatter;
3. `Base directory for this skill: <dir>`, so relative paths resolve;
4. a `<skill_files>` list of the skill's other files.

Built-in skills without a directory get only the note and body.

### Caveman switch

The switch is stored in the session as `Caveman mode: on` or `Caveman mode: off`.
It reacts only at the start of a message:

| Message starts with | Effect |
| :--- | :--- |
| `stop caveman` or `normal mode` | Unpins `caveman` |
| `caveman mode` or `/caveman` | Pins `caveman` again |

`/caveman status` reports the mode without changing it.

### Compaction trigger

When a session's context reaches 180,000 tokens, the plugin asks OpenCode to
compact it, once per compaction. It also adds a note to the compaction prompt so the
summary lists any skills the agent loaded on its own.

### Change it

The settings are constants at the top of `plugins/skill-attach.ts`:

| Constant | Default | Meaning |
| :--- | :--- | :--- |
| `ALWAYS` | `caveman`, `ponytail` | Skills pinned in every session |
| `COMPACTION_THRESHOLD` | `180_000` | Context size, in tokens, that triggers compaction |

## `english-output`

Adds one rule to every model request: write replies, plans, commit messages, code
comments, and docs in English, while keeping code, paths, commands, and quoted
errors exactly as they are. Text you wrote in another language is preserved, and
the agent switches language when you ask it to.

It applies to normal requests, compaction, and session titles. To use another
language, edit the rule in `plugins/english-output.ts` or delete the file.

## Disable a plugin

Delete or move its file out of `plugins/`. OpenCode reloads plugins when the folder
changes; run `/reload` if it doesn't.
