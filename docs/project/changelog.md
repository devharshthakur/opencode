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
  `approval-handoff`, `pr-offer`) are merged into one `workflow` skill.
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
- The `ponytail` skill, active in every session, for small complete changes.
- The `skill-attach` plugin. It keeps command skills active across follow-up
  messages and compaction, and triggers compaction at 180,000 tokens.
- `/gh`, for GitHub work in plain words: issues, pull requests, reviews, merges,
  releases, Actions runs, repositories, forks, and a triage overview. Reads run
  straight away, single additive writes after a preview, and the rest behind
  `github` gates.
- `github` gate IDs: `g1`, `g2`, and so on.
- Clarifying questions before a plan, asked in rounds.
- Commands start with a snapshot of Git status or a short project overview.
- Final reports list skipped scope and known shortcuts.
- A new documentation site.

### Changed

- `/gh` is now the only way oc opens a pull request. oc no longer offers one at
  the end of a task.
- `/plan` and `/fix` use the session model. `/discuss`, `/improve`, and
  `/fix:quick` run on `deepseek-v4.1-flash` with maximum reasoning; `/commit` and
  `/commit:auto` use `beam-contributor#high`; `/gh` uses `glm-5.3#high`.
- New default model for each agent.
- OpenCode's automatic compaction is off, and compaction keeps no recent
  conversation next to the summary.
- Terminal defaults: dark theme, no session tabs, sidebar shown when there's room.
- `@opencode/plugin` updated to 2.4.3.

### Removed

- The `caveman-auto` and `command-skills` plugins, replaced by `skill-attach`.

### Fixed

- `/setup` now follows the same plan and approval flow as `/plan`.
- Skills are restored after compaction.
- Commands pin every skill they always need, such as `workflow`. Pinned skills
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
