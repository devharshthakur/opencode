# Commands

Every slash command in oc, what it accepts, and what it's allowed to do. For help
choosing one, see [Choosing a command](../guides/).

## At a glance

| Command | Purpose | Changes files? |
| :--- | :--- | :--- |
| [`/ask`](#ask) | Answer a question about the project | No |
| [`/discuss`](#discuss) | Talk through a design and write a design record | Only the design record, if you agree |
| [`/plan`](#plan) | Plan a change, then build it after approval | After approval |
| [`/approve`](#approve) | Approve the pending plan, commit, or GitHub gate | Continues the approved work |
| [`/build`](#build) | Execute a pasted or attached plan directly, no gate | Yes |
| [`/quick`](#quick), `/qk` | Do a task straight away, no plan | Yes |
| [`/fix`](#fix) | Investigate a bug, then repair it after approval | After approval |
| [`/fix:quick`](#fix-quick) | Repair a small, known bug straight away | Yes |
| [`/improve`](#improve) | Audit the codebase and plan selected fixes | After approval |
| [`/setup`](#setup) | Adapt a setup guide to the project | After approval |
| [`/create:skill`](#create-skill) | Create a skill | After approval |
| [`/use:worker`](#use-worker) | Let helper agents build the current task | Follows the task's rules |
| [`/commit`](#commit) | Propose commits, then create them after approval | Commits only |
| [`/commit:auto`](#commit-auto) | Create commits straight away | Commits only |
| [`/gh`](#gh) | GitHub work: issues, PRs, reviews, releases, Actions, repos | Writes only after a preview or gate |

Arguments start with `:` and come before any other text, as in
`/plan :worktree Add dark mode`. oc rejects unknown or repeated arguments and lists
the valid ones instead of guessing. Every command uses the model active in your
session.

## Questions and design

### `/ask`

```text
/ask <question>
```

Answers from the code, documentation, and the `explore` helper. Never edits files,
runs shell commands, or writes a plan unless you ask for one. The read-only limit
applies to follow-up messages too, until you ask for something else.

### `/discuss`

```text
/discuss <topic>
```

Works through a design with you and produces a design record with a revision
number, such as `d1`. Read-only, like `/ask`. The only file it may write is
`docs/design/<slug>.md`, and only after you agree. It never implements anything.

- **Skill:** `discuss`

## Planned work

### `/plan`

```text
/plan [:branch | :worktree] <task>
```

Explores read-only, asks about anything unclear, and ends with an approval gate.
Approving builds the plan locally and leaves the changes uncommitted.

Without an argument, the work happens in your current checkout. `:branch` or
`:worktree` isolates it; use at most one. All three start from your local `HEAD`.
See [Isolation](../concepts/isolation) and the
[plan options](../guides/plan-and-build#options).

- **Skill:** `planning`, `gate`

### `/approve`

```text
/approve [:brief] [<gate-id>]
```

Approves the pending gate. It's the same as typing `approve r1`, `approve c1`, or
`approve g1`.
Without an ID, it works only when exactly one gate is pending.

`:brief` approves a plan gate but, instead of building, writes a self-contained
brief for another model to execute. It can't be used on a commit or GitHub gate. See
[Approval gates](../concepts/approval-gates).

Approving a plan pins it to the session and, above 60,000 tokens, compacts the session
first. An ID that doesn't match the latest plan leaves your files locked.

- **Skill:** `gate`, added to the current skills; an approved plan swaps `planning` and
  `gate` for `workflow`

### `/build`

```text
/build [:branch | :worktree] <plan>
```

Executes a pasted or attached plan directly, without a separate approval gate,
using the current session's model. Useful when you plan with a heavier model and
copy the plan into a fresh session on a faster or cheaper model. Running `/build`
is the approval; any copied `Gate:` block in the pasted plan is ignored.

Without an argument, `/build` honors the plan's `Execution:` isolation mode (or
defaults to your current checkout). `:branch` or `:worktree` overrides the checkout
mode; use at most one. If no plan is supplied, or the plan has unanswered questions
or no longer matches your checkout, `/build` stops instead of guessing. Changes stay
local and uncommitted.

- **Skill:** `workflow`

### `/fix`

```text
/fix <issue>
```

Reproduces the bug in a disposable copy of your project, tests hypotheses there,
and proposes a repair with evidence. Your checkout isn't touched until you approve
the repair plan. It diagnoses your current files, including uncommitted ones.

- **Skill:** `fix`, `gate`, `workflow`, `diagnosing-bugs`

### `/improve`

```text
/improve [:quick | :standard | :deep] [:<focus>...] [<paths or description>]
```

Audits read-only, lists prioritized findings, and waits for you to pick some. Picked
findings get a plan with an approval gate. Picking isn't approval.

Without arguments, it audits the whole repository at `:standard` depth with every
focus. The depth and focus options are listed in
[Improve a codebase](../guides/improve-codebase#options). Helper agents are allowed
for `/improve` work without `/use:worker`.

- **Skill:** `codebase-improve`, `planning`, `gate`

### `/setup`

```text
/setup <url, pasted guide, or skill>
```

Reads a setup guide, checks it against the project's existing tools and versions,
and plans the changes. Approving applies them in your current checkout, uncommitted.

- **Skill:** `setup`, `planning`, `gate`

### `/create:skill`

```text
/create:skill <what the skill should do>
```

Asks questions, proposes a skill design plan behind a plan gate, and writes the
skill after approval. The default location is the current project's
`.opencode/skills/<id>/SKILL.md`. Ask explicitly for the global `skills/` folder.
It asks before replacing an existing skill.

- **Skill:** `create-skill`, `gate`

## Direct work

### `/quick`

```text
/quick <task>
/qk <task>
```

Does the task straight away in the current checkout, with no plan and no gate,
however large it is. It still asks when a requirement is missing, confirms
destructive operations, and validates the result. `/qk` is an alias.

- **Skill:** `workflow`

### `/fix:quick` {#fix-quick}

```text
/fix:quick <issue>
```

Checks the issue in the code, makes the smallest root-cause repair, and runs focused
checks. No plan or gate. If the bug needs real investigation, it stops and suggests
`/fix`.

- **Skill:** `workflow`

### `/use:worker` {#use-worker}

```text
/use:worker [<task>]
```

Lets the `implement` and `ui` helpers build approved work for the current task, or
for the task you name. It adds no permissions: plan approval, isolation, and
delivery rules still apply. It ends when the task ends. See
[Use workers](../guides/use-workers).

- **Skill:** `worker`, `agent-handoff`, added to the current skills

## Delivery

None of the commands above commit or push. Only these three do, and `/gh` only
after you approve its gate.

### `/commit`

```text
/commit [:max=<n>] [<paths or description>]
```

Shows a table of proposed commits and ends with a commit gate. Nothing is staged
until you approve. Without a path or description it covers every change, including
untracked files. Changing the grouping or messages needs a new approval. A script checks the
series, and stops if files changed since the proposal, a file is unassigned or partly
staged, something looks like a secret, or a Git hook fails.

`:max=<n>` limits each commit to `<n>` files. See
[Limit the files per commit](../guides/commit-and-pr#limit-the-files-per-commit-max).

- **Skill:** `commit`, `gate`

### `/commit:auto` {#commit-auto}

```text
/commit:auto [:max=<n>] [<paths or description>]
```

Same as `/commit`, but running it is the approval: it commits, then shows the table.
It stops for secrets, unclear ownership, or staged changes outside the scope you
gave. It never amends or pushes. `:max=<n>` works the same way.

- **Skill:** `commit`

### `/gh`

```text
/gh [:repo=<owner>/<name>] [<request>]
```

Runs GitHub operations with the GitHub CLI from a plain-English request: issues,
pull requests, reviews, merges, releases, Actions runs, repositories, forks, and a
triage overview. Reads run straight away. A single additive write you asked for
runs after a preview. Merges, bulk changes, and PR delivery from local work wait
for a `github` gate (`g1`, `g2`, …), and irreversible operations get one gate each.

PR delivery commits, pushes, and creates or updates the PR, then replies with only
the link. Without `:repo=`, `/gh` uses the GitHub CLI's default repository. Bare
`/gh` asks what to do. See [Work with GitHub](../guides/github) and
[Commit and open a PR](../guides/commit-and-pr#open-a-pull-request-gh).

- **Skill:** `gh`, `gate`

## Where commands live

Each command is a Markdown file in `commands/`; the file name is the command name.
`commands/qk.md` is a symlink to `commands/quick.md`. To write your own, see
[Add your own command](../guides/customize#add-your-own-command).
