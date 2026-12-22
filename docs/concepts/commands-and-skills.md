# Commands and skills

Commands are what you type; skills are the procedures the agent follows. This page
explains how a command brings in the right skills, and which skills are always on.

## Commands

A command is a Markdown file in `commands/`. When you type `/plan Add dark mode`,
OpenCode reads `commands/plan.md`, inserts your text where the file says
`$ARGUMENTS`, and sends the result to the agent.

The command file sets the rules for that task: what the agent may change, whether a
plan is needed, and what happens after approval. Some commands also add live context
before the agent starts, such as the current Git status, so it doesn't spend time
looking it up.

## Skills

A skill is a folder in `skills/` with a `SKILL.md` file: a written procedure for one
kind of work, such as planning, debugging, or writing commits. Skills tell the agent
*how* to do something. They never give it permission to do more.

The agent gets a skill in one of three ways.

### 1. Always on

`caveman` (short replies) is active in every session from the first message;
`ponytail` (small, complete changes) is active on editing agents (`dev`,
`implement`, and `ui`), and `workflow` is auto-pinned on worker agents
(`implement`, `ui`, and `lead`).

### 2. Brought in by a command

The last line of a command file names its skills:

```md
<!-- opencode:skill planning gate -->
```

When you run the command, oc makes those skills active and drops the previous
command's skills. They stay active, including across plain follow-up messages,
until you run another command. A command lists only the skills its phase needs: `/plan`
brings in `planning` and `gate`, and approving the plan swaps them for `workflow`. A
command with an empty list, such as `/ask`, just clears the previous ones. `/approve`
and `/use:worker` add to the current skills instead of replacing them.

### 3. Loaded when needed

Some skills are loaded by the agent itself when a situation calls for them. For
example, it loads the debugging method during `/fix`, or the test-first method when
you ask for TDD. Most of these are hidden from the agent's skill list to keep every
request small, and they're loaded by exact name instead.

## Why skills are "pinned"

Skills from the first two groups are *pinned*: oc stores them with the session's
instructions instead of in the conversation. When a long session is summarized to
save space, the conversation is replaced, but pinned skills stay exactly as they
were. See [Compaction](./compaction).

## Learn more

- [Command reference](/reference/commands)
- [Skill reference](/reference/skills)
- [Add your own command](/guides/customize#add-your-own-command)
