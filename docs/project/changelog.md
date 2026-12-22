# Changelog

Notable changes to oc. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## Unreleased

### Breaking

- Command options are now arguments that start with `:`. Use `/plan :branch` and
  `/plan :worktree` instead of `/plan:branch` and `/plan:worktree`.
- The eleven `/improve:*` variants are replaced by one `/improve` command with
  depth and focus arguments, such as `/improve :deep :security`.
- The shared policy skills (`execution`, `cleanup`, `reporting`, `verification`,
  `approval-handoff`, `pr-offer`) are merged into two: `gate` for approvals and
  `workflow` for running, cleaning up, and reporting approved work.
- The `plan` skill is merged into `planning`. Custom commands that pin `plan` should
  pin `planning gate` instead.
- Agent models are set only in `opencode.jsonc`. Agent files no longer pin a
  model.
- `/pr` is removed. Ask `/gh` for a pull request in plain words, such as
  `/gh open a draft PR into dev`; it waits for a `github` gate before committing
  or pushing.

### Added

- `/discuss`, for talking through a design and saving a design record.
- Read-only `/gh` helper scripts that summarize the repository, issue and PR state,
  merge plans, contribution rules, and review feedback in compact form.
- `/fix:quick`, for small, known bugs without a plan.
- `/approve`, and numbered gate IDs: `r1`, `r2`, and so on for plans; `c1`, `c2`,
  and so on for commits.
- `/qk`, a short alias for `/quick`.
- The `planner` helper, for a plan draft from a heavier model on request.
- The `ponytail` skill, active on the agents that edit files, for small complete changes.
- The `skill-attach` plugin. It keeps command skills active across follow-up
  messages and compaction, and unlocks edits only when an approval matches the
  latest plan.
- The `context-budget` plugin. It limits every model's working window to 250,000
  tokens, so automatic compaction starts at 200,000.
- Approved plans are pinned word for word, and approving one in a session above
  60,000 tokens compacts it first.
- Attached images can be reopened after compaction.
- A commit script that checks a series, prints its table, and creates it in one step.
- `:max=<n>` on `/commit` and `/commit:auto`, to limit the files in each commit.
- Plans record key evidence and, when images are attached, visual requirements.
- Tests for the plugins and the commit script, run by `npm run check`.
- `/gh`, for GitHub work in plain words: issues, pull requests, reviews, merges,
  releases, Actions runs, repositories, forks, and a triage overview. Reads run
  straight away, single additive writes after a preview, and the rest behind
  `github` gates.
- `github` gate IDs: `g1`, `g2`, and so on.
- Clarifying questions before a plan, asked in rounds.
- Commands start with a snapshot of Git status or a short project overview.
- Final reports list skipped scope and known shortcuts.
- A new documentation site.
- A Dockerized docs preview, `npm run docs:docker`, served at port 4173.

### Changed

- `/gh` is now the only way oc opens a pull request. oc no longer offers one at
  the end of a task.
- Every command uses the session model; command files no longer pin models.
- New default model for each agent.
- OpenCode's automatic compaction is on. It runs in the background and keeps about
  8,000 tokens of recent messages next to the summary.
- Each command pins only the skills its phase needs, which shortens every request.
- Built-in formatters run after edits, and one text tool result is limited to 32 KB.
- Terminal defaults: `opencode-classic` theme, no session tabs, hidden session
  sidebar.
- `@opencode/plugin` updated to 2.6.7.

### Removed

- The `caveman-auto` and `command-skills` plugins, replaced by `skill-attach`.

### Fixed

- `/approve` no longer drops the `commit` or `gh` skill just before it's needed.
- `/setup` now follows the same plan and approval flow as `/plan`.
- Skills are restored after compaction.
- Commands pin every skill they always need. Pinned skills
  carry their base directory and file list, so the agent no longer reloads them
  with the `skill` tool.

## v1.0.0-beta

Released 2026-11-22. The first public beta.

- The `dev` and `chat` agents, and the `explore`, `verify`, `implement`, and `ui`
  helpers.
- Commands for questions, planning, quick tasks, bug fixes, audits, setup, skill
  creation, workers, commits, and pull requests.
- Plan approval before any change, with optional branch or worktree isolation.
- Short replies by default and English output in every session.
- Skills for planning, debugging, test-first work, commits, pull requests,
  browser testing, and the TanStack CLI.

[Releases on GitHub](https://github.com/devharshthakur/opencode/releases)
