# Quick tasks and questions

Not everything needs a plan. This guide covers the lighter commands: asking
questions, making quick edits, and talking through a design.

## Ask a question: `/ask`

```text
/ask How does the session cookie get refreshed?
```

`/ask` reads your code and documentation and answers. It can't run shell commands,
edit files, or change anything else, so it's always safe. If the question is
ambiguous, it looks things up first and then asks you to narrow it down.

## Make a quick change: `/quick`

```text
/quick Rename the "Submit" button to "Save changes"
```

`/quick` (or the shorter `/qk`) skips the plan and makes the change directly in
your current checkout. Running the command is the approval. oc still:

- asks if a requirement is genuinely missing;
- stops before anything destructive or much bigger than you asked;
- runs checks, reviews the diff, and reports what it did.

It never commits, and it never hands work to helper agents.

::: tip When to plan instead
If you'd want to review the approach before any code is written, use `/plan`.
`/quick` is for changes where the approach is obvious.
:::

## Talk through a design: `/discuss`

```text
/discuss How should we store user preferences across devices?
```

`/discuss` is a design conversation, not a build step. oc frames the problem,
checks your existing code and current documentation, then works through one
decision at a time: two or three options, the tradeoffs, and a recommendation.
It pushes back when an idea seems heavier than it needs to be.

When nothing is left to decide, you get a design record with a revision such as
`d1`. oc offers to save it as `docs/design/<name>.md` in your project, and only
writes it if you say yes.

A design approves nothing. When you're ready to build, start a plan from it:

```text
/plan Build the preferences sync from design d1
```

## Next steps

- [Plan and build a feature](./plan-and-build)
- [Fix a bug](./fix-a-bug)
