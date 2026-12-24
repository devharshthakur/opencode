# Why oc

oc is a global configuration for [OpenCode](https://opencode.ai/docs/). You install
it once, and every project you open gets the same agents, slash commands, and
workflows. This page explains what problem it solves and whether it suits you.

## The problem

Coding agents are fast, but speed without checkpoints causes familiar trouble:

- An agent misreads the request and rewrites the wrong files.
- A "quick fix" patches a symptom and hides the real bug.
- Changes get committed or pushed before anyone has looked at them.
- Long sessions fill the context window, and the agent forgets how it was told to work.

You can fix each of these with careful prompting every time. oc builds those habits
into the setup instead, so you don't have to.

## What you get

**A plan before any change.** `/plan` asks clarifying questions, then writes a short,
numbered plan. Your project stays untouched until you reply `approve r1`.

**Real debugging.** `/fix` reproduces the problem in a throwaway copy of your code,
proves the root cause, and only then proposes a repair.

**Separate delivery steps.** Building, committing, pushing, and opening a pull
request each need their own go-ahead. Approving a plan never commits anything.

**Specialist helpers.** Read-only helpers explore your code and review finished work.
When you ask for it, implementation helpers can take on approved steps.

**Lean by default.** Answers are in plain language, changes are as small as they can be while
still complete, and long sessions are summarized so they stay fast and cheap.

## Is it for you?

oc is a good fit if you:

- use OpenCode V2 and want a consistent workflow across projects;
- prefer to review a plan before code changes;
- want commits and pull requests to happen only when you ask.

It may not suit you if you want an agent that acts on its own without check-ins.
For small edits, oc has `/quick`, which skips the plan, but the design favors review.

## Next steps

- See [How it works](./how-it-works) for the big picture.
- Jump straight to [Install](./install).
