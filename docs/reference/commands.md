# Commands

Commands select a workflow and its authorization rules. Arguments narrow scope;
they do not broaden authority.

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

- `/plan*`, `/setup`, `/fix`: Git status and recent log.
- `/commit*`: `preflight.sh` output (branch, every untracked file, staged/unstaged statistics) and `conventions.sh` output (recent commit subjects, commit-convention files).
- `/pr`: `preflight.sh` output and recent commits. The agent then runs `pr-target.sh` once with your arguments quoted; it resolves remotes, base, head branch action, author/merge checks, `gh` auth, and existing PRs without mutating anything.
- `/improve`, `/setup`: `recon.py` project inventory (instructions, manifests, package managers, scripts, task targets, CI, tooling).

`/plan`, `/setup`, `/ask`, and `/discuss` ask clarifying questions until the task is unambiguous.

`/discuss` runs in `dev` with `/ask` limits and has no approval gate. Name its design file or
revision in a later `/plan` to treat the design's decisions as settled.

`/plan` uses local `HEAD` as the base and keeps delivery local and uncommitted.
Planning does not edit files, install dependencies, or mutate Git.

## Isolation variants

| Command | Isolation |
| :--- | :--- |
| `/plan:branch` | Local feature branch only; no worktrees |
| `/plan:worktree` | Separate local worktree; original checkout preserved |

Both keep the current model and require the same revisioned plan approval.

## Fix and improve

| Command | Focus |
| :--- | :--- |
| `/fix <issue>` | Diagnose in disposable storage and propose an evidence-backed repair |
| `/fix:quick <issue>` | Repair a small, well-defined issue directly |
| `/improve [scope]` | Standard audit across all areas, or only the given scope |

The optional scope accepts any mix of a depth (`quick`, `standard`, `deep`), focus
keywords (`bugs`, `security`, `perf`, `tests`, `debt`, `deps`, `dx`, `docs`,
`next`), files, folders, globs, or a prose description. With a scope, the audit
covers only that scope. Examples: `/improve dx`, `/improve deep server/`,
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
| `/pr [:<base>] [@<remote>] [draft] [merges]` | Commit changes, push, and create or update a PR | Invocation authorizes the PR flow |

`/commit` always shows the planned series as a table (ID, Type, Subject, Body, Files) before it acts.
`/commit:auto` still stops for secrets, unclear ownership, or staged changes outside
a narrower scope. `/pr` is the only way a PR is created: no workflow offers or
suggests one. It never force-pushes, merges, deploys, or closes issues.

### `/pr` targets

| Token | Meaning |
| :--- | :--- |
| `:<base>` | Base branch. Default `main`; if the target repo has no `main`, `/pr` blocks and names the real default. |
| `@<remote>` | Git remote whose repository receives the PR. Default: the push remote's repository, so a fork's parent is never targeted implicitly. |
| `draft` | Open a new PR as a draft. |
| `merges` | Allow merge commits in the outgoing history (default: blocked). Other checks still apply. |

Tokens may appear in any order, each at most once. Examples: `/pr` (feature branch
to `main`), `/pr :dev` (stacked PR), `/pr @upstream` (fork to upstream `main`),
`/pr :dev @upstream draft`, `/pr merges` (branch that merged the base in).

On `main`, `/pr` creates a `feat/` or `fix/` branch from local HEAD. On another
branch it reuses the branch only if it branched from the base; otherwise it blocks
and names the likely parent (for example, "re-run `/pr :dev`"). Scope is all
uncommitted changes plus commits ahead of the base. `/pr` blocks on secrets, merge
commits (unless `merges` is given), and commits by another author. It never creates a fork.

## Approvals

| Command | Purpose |
| :--- | :--- |
| `/approve [id] [brief]` | Send your approval reply for the single pending plan or commit gate |

Plan and `/commit` gates end with `Gate: <kind> <id>`: `r<N>` for plans, `c<N>` for
commit series. Reply `approve <id>` or run `/approve`. Bare `/approve` works only when
exactly one gate is pending and it is in the last assistant message with no changes
requested since. A stale, unknown, or mismatched ID authorizes nothing. The agent
states `Approved: <kind> <id>` and re-verifies scope before acting; changed scope
re-presents the gate with the next ID. `brief` applies to plan gates only. `/commit:auto`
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

Most commands attach a skill through a trailing marker. The workflow file is
authoritative; these are the primary dependencies:

| Commands | Skill |
| :--- | :--- |
| `/ask`, `/quick`, `/fix:quick` | None |
| `/plan*` | `plan` |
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
