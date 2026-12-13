# Choosing a command

Every task in oc starts with a slash command. The command decides how much the
agent may do, so picking the right one is the main choice you make. Use this page
to find it.

## Which command do I need?

| You want to… | Use | Changes files? |
| :--- | :--- | :--- |
| Understand something in the project | `/ask` | No |
| Think through a design before building it | `/discuss` | Only a design note, if you agree |
| Make a small, obvious change right now | `/quick` (or `/qk`) | Yes, without a plan |
| Build a feature or a multi-file change | `/plan` | After you approve |
| Execute a plan copied from `/plan` in a fresh session | `/build` | Yes, without another gate |
| Fix a bug whose cause you don't know | `/fix` | After you approve |
| Fix a small bug you already understand | `/fix:quick` | Yes, without a plan |
| Find what's worth improving | `/improve` | Only the findings you pick, after you approve |
| Adapt a setup guide to this project | `/setup` | After you approve |
| Create a custom skill for this project | `/create:skill` | After you confirm the design |
| Commit your changes | `/commit` or `/commit:auto` | Creates commits |
| Open a PR, or work with issues, reviews, releases, and repos | `/gh` | Writes only after a preview or gate |
| Let helper agents build approved steps | `/use:worker` | Follows the plan's rules |

If you're unsure, use `/plan`. It asks questions first and never changes anything
until you approve.

## Typing commands

Type the command, then your request in plain words:

```text
/plan Add rate limiting to the login endpoint
```

Some commands take options. An option starts with a colon and comes before your
request:

```text
/plan :worktree Add rate limiting to the login endpoint
/improve :deep :security src/auth/
```

Options only choose between a command's own variants; they never give the agent
more permission. An unknown option stops the command and lists the valid ones. The
full list is in the [command reference](/reference/commands).

## The guides

- [Plan and build a feature](./plan-and-build)
- [Fix a bug](./fix-a-bug)
- [Quick tasks and questions](./quick-tasks)
- [Improve a codebase](./improve-codebase)
- [Commit and open a PR](./commit-and-pr)
- [Work with GitHub](./github)
- [Use workers](./use-workers)
- [Customize oc](./customize)
