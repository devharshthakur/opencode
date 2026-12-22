---
name: tanstack-intent
description: Use when a task involves TanStack libraries installed in the current project. Discovers and loads version-matched package skills through the project's own TanStack Intent CLI before editing TanStack code.
---

# TanStack Intent

Use skills shipped inside the exact TanStack package versions installed in the current project. Intent resolves them from `node_modules` and workspace packages. It does not provide registry-wide discovery for libraries that are not installed.

## Workflow

1. Run commands from the project or workspace root.
2. Use only the project's installed Intent CLI, for example `pnpm exec intent ...` for a pnpm project or the equivalent local runner for the project's package manager. Do not use `pnpm dlx`, `npx @tanstack/intent@latest`, or another downloaded copy.
3. Before editing TanStack code for a substantial task, run `intent list --json`.
4. Select the most specific skill whose package and description match the task. Load it with `intent load <package>#<skill>` before changing files.
5. If the loaded skill references supporting files, resolve them relative to the skill directory. Use `intent load <package>#<skill> --path` to find that directory, then read only referenced files.
6. Follow the loaded guidance for the installed package version. Load additional skills only when the task spans multiple packages or concerns.

In a monorepo, run the check from the workspace root and prefer the skill from the local package being changed. Do not pass `--global` or `--global-only` unless the user explicitly asks to include globally installed packages.

## Fallback

If the project has no installed Intent CLI, no matching skill is listed, or loading fails:

- Report that Intent guidance is unavailable for that package.
- Use version-matched official documentation through the normal documentation route.
- Do not install a CLI or package, change `intent.skills`, or edit exclusions unless the user separately asks for that setup change.

Do not copy Intent skills into `.opencode/skills`, `.agents/skills`, or another skill directory. Updating the npm package updates its skills.
