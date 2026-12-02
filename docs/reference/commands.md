# Commands

Commands select a workflow and its authorization rules. Arguments narrow scope;
they do not broaden authority.

## Command arguments

A leading word that starts with `:` is an argument: `:name` or `:key=value`. It
selects a variant of the command's own workflow. Everything after the arguments is
your prompt (task, scope, issue, gate ID). A word without `:` is never an argument,
and a `:x` after the first non-argument word is prompt text. Unknown or duplicate
arguments, empty values, and conflicting pairs stop the command and list the valid
ones. A command that lists no arguments rejects any leading `:x`. Arguments never add
authority. OpenCode passes the input through unchanged, so the agent applies this
rule from the `dev` agent prompt; it is not enforced by the runtime, and the TUI does not
autocomplete arguments.

| Command | Arguments |
| :--- | :--- |
| `/plan` | `:branch`, `:worktree` (at most one) |
| `/improve` | Depth `:quick`, `:standard`, `:deep` (at most one); focus `:all`, `:bugs`, `:security`, `:perf`, `:tests`, `:debt`, `:deps`, `:dx`, `:docs`, `:next` |
| `/approve` | `:brief` |
| `/pr` | `:base=<branch>`, `:remote=<name>`, `:draft`, `:merges` |

Workflows with different authority stay separate commands: `/fix:quick`,
`/commit:auto`, `/use:worker`, `/create:skill`.

## Ask, plan, and build

| Command | Purpose | Writes |
| :--- | :--- | :--- |
| `/ask <question>` | Answer a project question with read-only discovery | No |
| `/discuss <topic>` | Discuss a software design and produce a design record `d<N>`; grants no implementation authority | Only `docs/design/<slug>.md`, after you confirm |
| `/quick <task>` | Execute directly without a planning gate | Local implementation only |
| `/plan <task>` | Plan in the current checkout, then implement after approval | After approval |
| `/setup <sources...>` | Plan a customized setup from docs, URLs, attachments, or skills | After approval |
| `/create:skill <idea>` | Design a local skill, then create it after design confirmation | After confirmation |

Commands pre-fill read-only, local-only context through fixed `!` blocks that never include your arguments, so agents start from complete facts instead of spending tool calls on discovery:

- `/plan`, `/setup`, `/fix`: Git status and recent log.
- `/commit*`: `preflight.sh` output (branch, every untracked file, staged/unstaged statistics) and `conventions.sh` output (recent commit subjects, commit-convention files).
- `/pr`: `preflight.sh` output and recent commits. The agent then runs `pr-target.sh` once with your arguments quoted; it resolves remotes, base, head branch action, author/merge checks, `gh` auth, and existing PRs without mutating anything.
- `/improve`, `/setup`: `recon.py` project inventory (instructions, manifests, package managers, scripts, task targets, CI, tooling).

`/plan`, `/setup`, `/ask`, and `/discuss` ask clarifying questions until the task is unambiguous.

`/discuss` runs in `dev` with `/ask` limits and has no approval gate. Name its design file or
revision in a later `/plan` to treat the design's decisions as settled.

`/plan` uses local `HEAD` as the base and keeps delivery local and uncommitted.
Planning does not edit files, install dependencies, or mutate Git.

## Isolation arguments

| Command | Isolation |
| :--- | :--- |
| `/plan :branch` | Local feature branch only; no worktrees |
| `/plan :worktree` | Separate local worktree; original checkout preserved |

Both keep the current model and require the same revisioned plan approval.

## Fix and improve

| Command | Focus |
| :--- | :--- |
| `/fix <issue>` | Diagnose in disposable storage and propose an evidence-backed repair |
| `/fix:quick <issue>` | Repair a small, well-defined issue directly |
| `/improve [:depth] [:focus...] [scope]` | Standard audit across all areas, or only the given depth, focus, and scope |

Arguments set a depth (`:quick`, `:standard`, `:deep`) and focus (`:bugs`, `:security`,
`:perf`, `:tests`, `:debt`, `:deps`, `:dx`, `:docs`, `:next`, `:all`). The scope after them
is any mix of files, folders, globs, or a prose description. With a scope, the audit
covers only that scope. Examples: `/improve :dx`, `/improve :deep server/`,
`/improve src/auth.ts`, `/improve slow startup in the CLI`.

Run `/improve` in `dev`. Audits are read-only and leave files unchanged. Selecting
findings is not implementation approval. The selected work still needs a plan and
approval. `/improve` tasks retain task-scoped worker authority through nested
workflows.

`/fix` performs read-only discovery first, then investigative mutations only in
separately owned disposable storage. It never mutates the original checkout during
diagnosis. Repair execution defaults to the current checkout and local `HEAD`, and
starts only after approval.

`/fix:quick` authorizes a scoped local repair without a separate plan. It verifies
the issue and consults current documentation when relevant. If substantial
investigation or a larger change is needed, it stops and suggests `/fix`. It does
not use `/fix`'s disposable-diagnosis workflow or authorize commits or publishing.

## Delivery

| Command | Purpose | Gate |
| :--- | :--- | :--- |
| `/commit [scope]` | Propose coherent local commits | `approve c<N>` or `/approve` before staging or committing |
| `/commit:auto [scope]` | Create coherent local commits | Invocation authorizes scoped local commits |
| `/pr [:base=<branch>] [:remote=<name>] [:draft] [:merges]` | Commit changes, push, and create or update a PR | Invocation authorizes the PR flow |

`/commit` always shows the planned series as a table (ID, Type, Subject, Body, Files) before it acts.
`/commit:auto` still stops for secrets, unclear ownership, or staged changes outside
a narrower scope. `/pr` is the only way a PR is created: no workflow offers or
suggests one. It never force-pushes, merges, deploys, or closes issues.

### `/pr` targets

| Argument | Meaning |
| :--- | :--- |
| `:base=<branch>` | Base branch. Default `main`; if the target repo has no `main`, `/pr` blocks and names the real default. |
| `:remote=<name>` | Git remote whose repository receives the PR. Default: the push remote's repository, so a fork's parent is never targeted implicitly. |
| `:draft` | Open a new PR as a draft. |
| `:merges` | Allow merge commits in the outgoing history (default: blocked). Other checks still apply. |

Arguments may appear in any order, each at most once. Examples: `/pr` (feature branch
to `main`), `/pr :base=dev` (stacked PR), `/pr :remote=upstream` (fork to upstream `main`),
`/pr :base=dev :remote=upstream :draft`, `/pr :merges` (branch that merged the base in).

On `main`, `/pr` creates a `feat/` or `fix/` branch from local HEAD. On another
branch it reuses the branch only if it branched from the base; otherwise it blocks
and names the likely parent (for example, "re-run `/pr :base=dev`"). Scope is all
uncommitted changes plus commits ahead of the base. `/pr` blocks on secrets, merge
commits (unless `:merges` is given), and commits by another author. It never creates a fork.

## Approvals

| Command | Purpose |
| :--- | :--- |
| `/approve [:brief] [id]` | Send your approval reply for the single pending plan or commit gate |

Plan and `/commit` gates end with `Gate: <kind> <id>`: `r<N>` for plans, `c<N>` for
commit series. Reply `approve <id>` or run `/approve`. Bare `/approve` works only when
exactly one gate is pending and it is in the last assistant message with no changes
requested since. A stale, unknown, or mismatched ID authorizes nothing. The agent
states `Approved: <kind> <id>` and re-verifies scope before acting; changed scope
re-presents the gate with the next ID. `:brief` applies to plan gates only. `/commit:auto`
and `/pr` do not use gates. Approval is instruction-driven, not a runtime
hook.

## Workers

| Command | Purpose |
| :--- | :--- |
| `/use:worker [task]` | Directly authorize task-scoped worker execution for the task |

`@worker` is the equivalent mention form. Explicitly invoking either command
authorizes worker execution for that task without a separate worker-use confirmation
prompt. That authorization covers additional workers for that task, not new scope,
and preserves implementation-plan, isolation, and delivery gates.

## Command-to-skill mapping

Each command pins its skills through a trailing marker, replacing the previous
command's skills; pinned skills survive compaction. `caveman` and `ponytail` are
pinned in every session. The workflow file is authoritative; these are the primary
dependencies:

| Commands | Skill |
| :--- | :--- |
| `/ask`, `/quick`, `/fix:quick` | None (clears the previous command's skills) |
| `/plan` | `plan` |
| `/discuss` | `discuss` |
| `/setup` | `setup` |
| `/fix` | `fix` |
| `/improve` | `codebase-improve` |
| `/commit*` | `commit` |
| `/pr` | `pr` |
| `/use:worker` | `worker` |
| `/create:skill` | `create-skill` |

See the command files in
[`commands/`](https://github.com/devharshthakur/opencode/tree/main/commands) for exact
scope, constraints, and argument handling.
