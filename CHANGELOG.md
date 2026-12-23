# Changelog

Notable changes to oc. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Breaking

- Use leading `:` arguments for command options
- Remove superseded shared skills
- Rewrite the documentation site as `oc`

### Added

- Add optional `planner` and centralize model config
- Add clarification rounds and shared question style
- Prefill read-only `Git` snapshot blocks
- Unify plan and commit gates with typed ids and `/approve` command
- Add `/fix:quick` for direct scoped repairs
- Require commit table for all commit output
- Make `/pr` the only PR delivery path
- Prefill commit conventions and full preflight
- Resolve targets with `pr-target.sh`
- Prefill bounded project recon
- Attach `ponytail` from command markers
- Report skipped scope and known shortcuts
- Replace variants with one scoped command
- Add `/discuss` design workflow
- Allow merge commits with the merges token
- Pin skills with skill-attach
- Include pinned skill base directory and file list
- Dockerize docs preview
- Replace `/pr` command with `/gh`
- Replace `/pr` skill with `/gh`
- Add GitHub operations reference
- Add GitHub context and contribution helpers
- Add GitHub item and shared helper scripts
- Add GitHub merge-plan and review helpers
- Add workflow locks and `Code Mode` guards
- Add `policies` and prompt permissions to sample config
- Add `scripts/check.mjs` validation behind `npm run check`
- Scope `skill-attach` pins by `session.agent`
- Add project-local /update:skills command and check coverage
- Add `/build` command to execute supplied plans directly
- Align `workflow` and `ponytail` with `/build`
- Add read-only `auditor` coordinator
- Add no-edit `lead` coordinator
- Allow depth-1 specialists to dispatch bounded `explore`
- Update `dev` and `ui` for depth-2 routing
- Apply `v2.6` tui options and sample coordinator models
- Route multi-step plans through `lead`
- Route standard and deep audits through `auditor`
- Allow `auditor` sweeps in `ask` and `discuss`
- Add `tanstack-intent` skill
- Cap model windows with `context-budget` plugin
- Match plan approvals to the latest gate
- Check and create series with `series.py`
- Add `:max=<n>` limit to commit commands

### Changed

- Condense handoff and execution guidance
- Fold shared policies into workflow
- Inline subagent result formats
- Rename PR references to `/gh`
- Rename PR target resolver to `/gh`
- Convert `planning` doc to pinned hidden skill
- Rename `smoke-test` to `browser-check`
- Split merge and `pr-delivery` references
- Split approval gates into `gate` skill
- Define worker authority and dispatch in `worker`
- Load `gate` and `worker` rules on demand
- Merge `plan` skill into `planning`
- Point `fix` and `create-skill` at `gate`
- Point improve audits at `gate` and `worker`
- Use `gate` and proposed commit series in `gh`
- Pin `planning` and `gate` in planning commands
- Pin `gate` in `fix`, `gh`, and `create:skill` commands
- Pin `gate` and `worker` in approval commands

### Fixed

- Reset skill attachments after compaction
- Raise question limits in shared question style
- Align `/setup` with the `/plan` workflow
- Harden `implement` allowlist and add `execute` to `ui`
- Align `fix` revision format and web guidance
- Drop phantom `ultracave` and `megacave` modes
- Guard code mode session and automation calls in `skill-attach`

## [1.0.0-beta] - 2026-11-22

### Added

- Project init
- Add issue agent
- Created personal skills
- Fix agent now plans-first with explicit approval gate
- Add combined build agent replacing plan+execute
- Add combined build+ agent replacing plan++execute
- Enhance agent workflows with base-branch templating, question tool, explicit approvals
- Docs-first routing and search budget for init agents
- Enforce question tool for all gates + update models
- Add chat agent
- Add plan agent
- Add external_directory permission example
- Playwright skills setup
- Add commit and github-issue-analysis commands
- Add init command
- Add issue resolution agent
- Add scoped implementation and validation skills
- Add plan, build, and implement workflow skills
- Re-add tanstack-cli skill
- Add commit and auto-commit commands
- Make external skills explicit-only
- Add experimental workflow-pilot core
- Gate tasks on task-owned resource cleanup
- Add documentation-driven `/setup` command
- Add evidence-first `codebase-improve` audits
- End plans with inline approval statements
- Unify plan approval and add session todo transfer
- Add JSON handoffs and independent verification
- Add chrome devtools, smoke-test, and tanstack CLI skills
- Execute approved plans directly by default
- Add create-skill command and skill
- Default to all current changes
- Default to small coherent commit series
- Add ui worker and pin implement to max effort
- Settle every decision in one sweep before drafting
- Auto-load caveman with durable session state
- Attach core skills from command markers
- Expose shared policies as standalone skills
- Add the English-output rule plugin
- Reattach caveman after compaction
- Add bug diagnosis, TDD, and agent-writing skills
- Present messages and file counts
- Standardize PR body and chat result
- Authorize execution on explicit invocation

### Changed

- Inline git workflows, drop ht-git dependency
- Switch flash agents to OpenCode Zen provider
- Remove obsolete execute, plan, plan+ agents
- Update build, edit, readme
- Remove unused fix and issue agents
- Simplify build prompt, remove redundant policy
- Restore chat agent, narrow ask to project, clarify plan routing
- Moved custom skills to agents folder
- Removed
- Remove legacy slash commands
- Delegate commit command to global skill
- Replace plan, build, and issue agents with skill workflows
- Add skill-invoking plan, build, and implement commands
- Rename implement-branch to implement:branch
- Consolidate delivery and repair guidance
- Replace implement with approval-gated deliver
- Rename `external-skills-manual` to `skill-policy`
- Replace `ask`/`edit` with `dev` and visible workers
- Run the current model and gate fix and PR work
- Drop provider and repair skills, add `fix` and `pr`
- Replace JSON worker handoffs with Markdown templates
- Remove the external skill discovery policy
- Split chrome-devtools into focused skills
- Remove the review-evidence utility
- Diagnose in disposable environments
- Split setup planning from plan
- Trim dev guidance

### Fixed

- Use of question tool more refined for build agents
- Refined ask and issue agents
- Agents colors
- Allow bash for plan agent
- Shift the default models to `opencode-go/deepseek-v4-flash`
- Package versions
- Remove `package.lock.json`
- Updated worktree management

[Releases on GitHub](https://github.com/devharshthakur/opencode/releases)
