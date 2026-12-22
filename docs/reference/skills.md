# Skills

Every skill in oc and when it's used. For how skills are activated and pinned, see
[Commands and skills](../concepts/commands-and-skills).

Skills marked *hidden* don't appear in the agent's skill list. They're loaded by
exact name when a command or another skill calls for them, which keeps every
request small.

## Always on

| Skill | What it does |
| :--- | :--- |
| `caveman` | Short, direct replies that keep every technical detail. Turn it off with `stop caveman` or `normal mode`. |
| `ponytail` | Smallest complete change: reuse before writing, delete before adding, and finish every caller a change touches. Pinned on editing agents (`dev`, `implement`, `ui`). Adapted from DietrichGebert/ponytail (MIT). Hidden. |

## Command skills

Each is brought in by its command and stays active until you run another one.

| Skill | Command | What it does |
| :--- | :--- | :--- |
| `fix` | `/fix` | Investigates a bug in a disposable environment and proposes a repair with evidence. |
| `codebase-improve` | `/improve` | Audits the codebase, prioritizes findings, and plans the ones you pick. |
| `discuss` | `/discuss` | Runs a design conversation and produces a design record. |
| `setup` | `/setup` | Adapts a documented setup to the current project and plans it. |
| `create-skill` | `/create:skill` | Designs a project-local skill and writes it after plan-gate approval. |
| `commit` | `/commit`, `/commit:auto` | Groups changes into small commits that follow the project's conventions. |
| `gh` | `/gh` | Runs GitHub operations through tiered previews and `github` gates, including PR delivery from local work. |
| `worker` | `/use:worker` | Turns on helper agents for the current task and defines when they may be used. |

All of these are hidden.

## Shared skills

Used by commands and by the command skills. All five are hidden.

| Skill | What it does |
| :--- | :--- |
| `planning` | Discovery limits, clarification rounds, and the plan format. Pinned by `/plan`, `/setup`, and `/improve`. |
| `gate` | The rules behind every gate: what it looks like and what an approval covers. Pinned by every command that ends in a gate. |
| `workflow` | How approved work runs, how temporary files and processes are cleaned up, and what the final report contains. Pinned once a plan is approved, by `/build`, `/quick`, `/fix`, and `/fix:quick`, and on the `implement`, `ui`, and `lead` helpers. |
| `agent-handoff` | How `dev` writes briefs for helpers and checks what they send back. |
| `git-isolation` | Creates the approved branch or worktree before any edit. Never commits or pushes. |

## Method skills

Loaded when the work calls for them, or when you ask.

| Skill | Used for |
| :--- | :--- |
| `diagnosing-bugs` | Nontrivial bugs and performance regressions: reproduce, form hypotheses, test them. |
| `tdd` | Test-first work, when you ask for it. |
| `writing-for-agents` | Writing or reviewing commands, skills, and other instructions for agents. |

These three are the only skills, besides `caveman`, that appear in the agent's
skill list.

## Tool skills

Hidden; loaded by exact name for the matching tool.

| Skill | Used for |
| :--- | :--- |
| `browser-check` | Generic browser verification pass using whichever browser tool is connected (`browse` MCP, built-in `browser`, or Chrome DevTools MCP) when no project-local `smoke-test` skill defines the full procedure. |
| `tanstack-cli` | The TanStack CLI: scaffolding apps, add-ons, and docs lookups. |
| `chrome-devtools` | Debugging and automating pages through the Chrome DevTools MCP server. |
| `chrome-devtools-cli` | Scripting Chrome DevTools from the shell. |
| `a11y-debugging` | Accessibility audits: semantics, labels, focus, contrast. |
| `cookie-debugging` | Cookies, sessions, and authentication errors. |
| `debug-optimize-lcp` | Largest Contentful Paint and page-load speed. |
| `inspect-in-devtools` | Working with the DevTools UI alongside you. |
| `memory-leak-debugging` | Heap snapshots and memory leaks. |
| `troubleshooting` | Chrome DevTools MCP connection problems. |

The Chrome DevTools skills live in `skills/chrome-dev-tools/` and are used when the
`chrome-devtools` MCP server (disabled in the sample config) is enabled; `browser-check`
also works directly with `browse` MCP or OpenCode Desktop's built-in `browser`.

## Helper scripts

Some skills include scripts that do the repeatable parts. Only `series.py` changes your
project, by creating commits you approved.

| Script | Used by | What it does |
| :--- | :--- | :--- |
| `skills/codebase-improve/scripts/recon.py` | `/improve`, `/setup` | Prints a short overview of the project for the agent to start from. |
| `skills/fix/scripts/diagnostic-env.py` | `/fix` | Copies your current files into a disposable folder for investigation. |
| `skills/git-isolation/scripts/preflight.sh` | Approved work | Checks the checkout state before any edit. |
| `skills/commit/scripts/conventions.sh` | `/commit`, `/commit:auto` | Shows recent commit subjects and any commit convention files. |
| `skills/commit/scripts/series.py` | `/commit`, `/commit:auto`, `/gh` | Checks a commit series, prints its table, and creates the commits. |
| `skills/gh/scripts/pr-target.sh` | `/gh` | Resolves the base branch and target repository for PR delivery. |
| `skills/gh/scripts/context.sh` | `/gh` | Works out which repository to act on and your access to it. |
| `skills/gh/scripts/item.sh` | `/gh` | Shows the current state of issues and pull requests, with a fingerprint to spot later changes. |
| `skills/gh/scripts/merge-plan.sh` | `/gh` | Picks the merge method, lists what blocks a merge, and decides which branches to delete. |
| `skills/gh/scripts/contrib.sh` | `/gh` | Finds a project's contribution guides, templates, AI-use rules, and possible duplicates. |
| `skills/gh/scripts/review.sh` | `/gh` | Summarizes a pull request's changed files, reviews, checks, and open review threads. |

## Where skills live

Each skill is a folder with a `SKILL.md` file. The folder name is the skill's ID.
Global skills are in `skills/` here; project skills go in a project's
`.opencode/skills/`. A skill is hidden when its front matter sets
`metadata.opencode/autoinvoke: false`.
