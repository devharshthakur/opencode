# Skills

Skills add method to a task; they do not add authority. Tool permissions, approval
boundaries, and user limits still apply. Command files and skill files are the
authoritative references.

Skills load at their trigger, at a command-declared stage, or on explicit request.
Workflow, shared, tool, and Chrome DevTools skills set `opencode/autoinvoke: false`
so they stay out of the per-step skill list (saving input tokens). Commands attach
workflow skills; others load by exact ID, and `agents/dev.md` names the hidden domain
skills. Only `caveman` and the method skills are advertised.

## Workflow skills

| Skill | Purpose |
| :--- | :--- |
| `plan` | Plan project changes without switching models or implementing before approval |
| `discuss` | Discuss a software design and produce a revisioned design record; grants no implementation authority |
| `fix` | Investigate in disposable storage and propose evidence-backed repairs |
| `worker` | Authorize task-scoped worker execution directly via explicit invocation |
| `git-isolation` | Prepare explicitly approved local branch or worktree isolation |
| `codebase-improve` | Audit a codebase, prioritize findings, then plan selected work |
| `setup` | Adapt a documented setup to the current project and plan it |
| `ponytail` | Smallest complete change with phase-routed scope challenge; root-cause fixes for `/fix*`. Pinned in every session |

These skills define investigation and approval flow. They do not grant implementation
authority on their own.

## Delivery skills

| Skill | Purpose |
| :--- | :--- |
| `commit` | Create explicitly authorized, scoped local commits under a confirmation policy |
| `pr` | Prepare commits and create or update a verified GitHub PR, only on explicit `/pr` |

Commits, pushes, and pull requests remain separate gates. Delivery skills preserve
unrelated work and stop on ambiguous scope.

## Helper scripts

Deterministic, read-only helpers replace discovery that agents would otherwise run
call by call. Agents run them per their skill's usage contract without reading them.

| Script | Used by | Output |
| :--- | :--- | :--- |
| `git-isolation/scripts/preflight.sh` | `/commit*`, `/pr`, `workflow` execution, isolation, `/fix` | Branch, HEAD, status with every untracked file, diff statistics, worktrees |
| `commit/scripts/conventions.sh` | `/commit*`, commits inside `/pr` | Recent commit subjects and commit-convention files |
| `pr/scripts/pr-target.sh` | `/pr` | Resolved PR target facts, `BLOCKER:` lines, `result: ready\|blocked` (exit 0/3; 2 for bad arguments) |
| `codebase-improve/scripts/recon.py` | `/improve`, `/setup` | Bounded project inventory; never opens env or credential files |
| `fix/scripts/diagnostic-env.py` | `/fix` | Disposable diagnostic copy lifecycle (`inspect`, `create`, `status`, `remove`) |

`pr-target.sh` implements `pr/references/targets.md`; keep the two in sync.

## Shared policy skills

| Skill | Purpose |
| :--- | :--- |
| `shared/workflow` | Worker authority, approval gates (`approve r<N>`, `approve c<N>`, `/approve`, `:brief`), approved execution, task tests, resource cleanup, completion reports |
| `shared/agent-handoff` | Parent-side subagent briefs, result acceptance, diff-based `verify` reviews, continuations |

`shared/planning.md` is the planning procedure shared by `/plan` and `/setup`.

These policies are cross-cutting. Commands and workers reference them rather than
redefining approval, evidence, or cleanup rules.

## Tool skills

| Skill | Purpose |
| :--- | :--- |
| `caveman` | Compact terse-voice style, pinned in every session by `skill-attach.ts` |
| `create-skill` | Design an accurate project-local skill from context and a confirmed design |
| `smoke-test` | Smoke test a web application in the browser through Chrome DevTools MCP |
| `tanstack-cli` | Use the TanStack CLI for scaffolding, add-ons, docs, and version pinning |

## Method skills

| Skill | Purpose |
| :--- | :--- |
| `diagnosing-bugs` | Diagnose a reported bug or regression with reproducible symptoms and hypotheses |
| `tdd` | Apply test-first work with a red-green-refactor method when requested or approved |
| `writing-for-agents` | Design, write, or review instructions consumed by agents |

Method skills load only when their trigger applies. They do not automatically add
tests, dependencies, or workflow gates.

## Chrome DevTools skills

| Skill | Purpose |
| :--- | :--- |
| `chrome-devtools` | Debug, troubleshoot, and automate pages through Chrome DevTools MCP |
| `chrome-devtools-cli` | Automate browsers with Chrome DevTools through shell commands |
| `a11y-debugging` | Audit semantic HTML, ARIA, focus, keyboard navigation, tap targets, and contrast |
| `cookie-debugging` | Inspect cookies, sessions, authentication redirects, and consent behavior |
| `debug-optimize-lcp` | Debug and optimize Largest Contentful Paint |
| `inspect-in-devtools` | Connect to the DevTools UI for interactive inspection and review |
| `memory-leak-debugging` | Capture, compare, and inspect heap snapshots for leaks |
| `troubleshooting` | Resolve Chrome DevTools MCP connection and target failures |

These skills live under `skills/chrome-dev-tools/` and require the corresponding
Chrome DevTools MCP setup where their instructions call for it.

## Skill layout

```text
skills/
├── <skill>/SKILL.md
├── shared/<policy>/SKILL.md
└── chrome-dev-tools/<skill>/SKILL.md
```

Skills may include supporting references next to `SKILL.md`. Load a skill's directory
files only when that skill's instructions call for them.

Browse the full tree under
[`skills/`](https://github.com/devharshthakur/opencode/tree/main/skills) for exact
instructions and dependencies.
