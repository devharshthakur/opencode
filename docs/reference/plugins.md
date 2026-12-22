# Plugins

oc ships three small plugins in `plugins/`. OpenCode loads them automatically; the
only dependency is `@opencode/plugin`, pinned in `package.json`.

## `skill-attach`

Keeps the right skills active across the session (including after
[compaction](../concepts/compaction)), enforces command workflow locks, and guards
unpermissioned Code Mode tools.

### Pinning

A pinned skill is stored in the session's instructions, under the key
`skill.<id>`, rather than in the conversation. The plugin:

1. pins `caveman` on every session by default, `ponytail` on editing agents
   (`dev`, `implement`, `ui`), `workflow` on worker agents (`implement`, `ui`,
   `lead`), and `agent-handoff` on coordinator agents (`lead`, `auditor`);
2. reads trailing `<!-- opencode:skill ... -->` markers on a command and pins those
   skills, replacing the previous command's skills (commands with a `keep` or
   `approve` lock marker add to them instead);
3. clears the previous command's skills when the marker is empty;
4. re-pins any missing always-on skills for the session's agent after every compaction.

The marker looks like this:

```md
<!-- opencode:skill planning gate -->
```

Skill IDs are separated by spaces. A marker lists every skill the command always
needs, including shared ones such as `gate`. The marker is removed from the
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

### Workflow locks

Commands can also include a trailing lock marker:

```md
<!-- opencode:lock plan -->
```

The marker is stripped before the model sees the prompt, and the active lock is
stored in the session instruction entry `workflow-lock` alongside pure-`deny`
session permissions (`ctx.session.update`), so child subagents never inherit extra
`allow` rules:

| Marker | Commands | Enforcement |
| :--- | :--- | :--- |
| `ask` | `/ask` | Denies `edit`, `shell`, and `implement`/`ui`/`lead` subagents |
| `discuss` | `/discuss` | Denies `shell` and `implement`/`ui`/`lead` subagents; `permission.hook("evaluate")` denies every `edit` outside `docs/design/<slug>.md` |
| `plan` | `/plan`, `/improve`, `/setup`, `/create:skill` | Denies `edit` and `implement`/`ui`/`lead` subagents until approval |
| `fix` | `/fix` | Denies `implement`/`ui`/`lead` subagents; `permission.hook("evaluate")` denies every `edit` inside the original checkout until approval |
| `keep` | `/use:worker` | Preserves the current workflow lock |
| `approve` | `/approve` | Unlocks `plan` and `fix` when the approval matches the pending plan gate |

Commands with `<!-- opencode:skill ... -->` and no lock marker (such as `/build`,
`/quick`, or `/fix:quick`) clear any active lock.

### Approvals

`approve r<N>` and `/approve` are checked against the conversation:

- The ID must match the latest gate of its kind that the agent presented. `/approve`
  without an ID needs exactly one gate in the last message that has any.
- Gates from before the last workflow command or plan approval no longer count.
- If no gate matches, edits stay locked.

A matched plan approval (without `:brief`) then:

1. clears the lock and swaps `planning`, `gate`, and `codebase-improve` for `workflow`;
2. pins the plan word for word under `approved-plan`, until another command starts;
3. compacts the session first when it's above 60,000 tokens.

Commit and GitHub approvals keep the `commit` or `gh` skill pinned.

### Attached images

Each attached PNG, JPEG, GIF, or WebP is listed by path under `session-images`, so the
agent can reopen it after compaction. Images pasted inline or stored in the system
temporary folder are first copied to `images/` in OpenCode's temporary folder.

### Code Mode guards

A `tool.hook("execute.before")` hook calls `ctx.permission.assert` on built-in Code
Mode tools that bypass normal file permissions:

- `opencode_worktree_create`, `opencode_worktree_remove`, `opencode_session_create`,
  `opencode_session_prompt`, `opencode_session_move`, `opencode_session_interrupt`,
  `opencode_session_rename`, and
  `automation_create`/`update`/`delete`/`pause`/`resume` require `edit`;
- `opencode_worktree_list` and `automation_list` require `read`.

This keeps read-only agents (`chat`, `planner`, `auditor`) and locked sessions from
mutating worktrees, sessions, or automations through Code Mode. `automation_*`,
`opencode_session_create`, `opencode_session_prompt`, and
`opencode_session_interrupt` are also asserted against their normalized tool action
so allowlisted agents (`chat`, `planner`, `auditor`, `lead`, `implement`, `ui`)
cannot invoke them via `read` or `edit`.

### Compaction note

OpenCode handles automatic compaction natively (`compaction.auto` and `buffer` in
`opencode.jsonc`). `skill-attach` adds a note to the compaction prompt so the summary
lists any skills the agent loaded on its own, and restores missing always-on pins
after compaction ends.

### Change it

The settings are constants at the top of `plugins/skill-attach.ts`:

| Constant | Default | Meaning |
| :--- | :--- | :--- |
| `PONYTAIL_AGENTS` | `dev`, `implement`, `ui` | Agents that receive the pinned `ponytail` skill |
| `WORKFLOW_AGENTS` | `implement`, `ui`, `lead` | Worker agents that receive an auto-pinned `workflow` skill |
| `HANDOFF_AGENTS` | `lead`, `auditor` | Coordinator agents that receive an auto-pinned `agent-handoff` skill |
| `PLANNING_SKILLS` | `planning`, `gate`, `codebase-improve` | Skills dropped when a plan is approved |
| `APPROVAL_COMPACT_TOKENS` | `60000` | Session size above which approving a plan compacts first |
| `LOCK_PERMISSIONS` | Per-mode deny rules | Session permissions applied for `ask`, `discuss`, `plan`, and `fix` |
| `CODEMODE_GUARD` | `opencode_*`, `automation_*` | Code Mode tools checked via `ctx.permission.assert` (`CODEMODE_TOOL_ACTION` also checks normalized tool action) |

## `context-budget`

Keeps requests small:

- Limits every model's working window to 250,000 tokens (`WINDOW`). With
  `buffer: "20%"`, [compaction](../concepts/compaction) then starts at 200,000 tokens.
  Models with a smaller window keep their own.
- Removes the image and video creation tools' signatures from the prompt
  (`UNPINNED_TOOLS`). The agent can still find and use both tools.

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
