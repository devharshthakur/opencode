---
description: Sync external vendored skills in this config repo from upstream while keeping OpenCode V2 adaptations
subagent: false
---

Project-local maintenance command for this OpenCode configuration repository only. Execute directly in `dev` with the current session model; no worker.

Accepted arguments: none (reject any leading `:x` argument and state that no `:` arguments are accepted). Optional remaining input names one or more Source IDs from the Sources table; empty input updates all registered sources.

Invocation authorizes fetching upstream skill files and updating only the registered local skill directories (plus `agents/dev.md` hidden-skills list and `docs/reference/skills.md` when upstream adds or removes a skill ID). Preserve unrelated edits. Local uncommitted delivery only: no isolation, staging, commits, push, or PR.

## Sources

Add new externally copied skill sets as rows here so future `/update:skills` runs sync and adapt them consistently:

| Source ID | Upstream | Local target | Hidden | Required OpenCode V2 adaptations |
| :--- | :--- | :--- | :--- | :--- |
| `chrome-devtools` | `https://github.com/ChromeDevTools/chrome-devtools-mcp` (`main`, `skills/`) | `skills/chrome-dev-tools/` | Yes | Keep `metadata.opencode/autoinvoke: false` on every `SKILL.md`; use `opencode.jsonc` `mcp.servers` (`vpx`, live reload / `/reload`, `timeout.catalog`/`timeout.execution`) instead of `mcpServers`, Gemini CLI, Claude Desktop, or Codex config snippets; replace client read-only/Plan Mode text with OpenCode agent permissions, `policies`, and workflow locks; route diagnostic log files to the approved temp directory under `workflow` Resources; in `inspect-in-devtools`, forbid background watcher subagents (subagents deny `chrome-devtools_*`), default to one-shot `timeout: 0`, and limit inline `timeout: 10000` watching to explicit user opt-in. |

## Procedure

1. **Verify checkout:** Confirm `skills/`, `scripts/check.mjs`, and `opencode.sample.jsonc` exist in the current checkout; stop if invoked outside this configuration repository.
2. **Resolve selection:** Reject any leading `:x` argument. Match remaining space-separated tokens against `Source ID` in the Sources table (empty selects all rows). Stop and list valid IDs if any token is unknown.
3. **Fetch and diff upstream:** Fetch the upstream GitHub tree and raw files for each selected source (for example via `fetch` in `execute` against `api.github.com` and `raw.githubusercontent.com`, or read-only `gh api`). Record the upstream tree or commit SHA and classify files as added, updated, unchanged, or removed upstream. If upstream is unreachable or rate-limited, stop without modifying local files.
4. **Sync files:** Copy new and updated upstream files into the source's local target directory. Remove files deleted upstream only after confirming they are not intentional local-only additions.
5. **Apply OpenCode V2 adaptations:** Review every added or updated file against the source row and these global rules:
   - Keep valid YAML frontmatter (`name`, `description`) and `metadata.opencode/autoinvoke: false` when `Hidden` is `Yes`.
   - Adapt MCP/client configuration snippets to OpenCode V2 (`opencode.jsonc`, `.opencode/opencode.jsonc`, `opencode.sample.jsonc`, `mcp.servers`, live reload / `/reload`, `vpx` where matching `AGENTS.md` and `opencode.sample.jsonc`).
   - Route temp logs and artifacts to the approved temp directory under `workflow` Resources.
   - Align permission, read-only, and subagent instructions with `agents/*.md`, `policies`, workflow locks, and `AGENTS.md` (never weaken gates, embed secrets, or direct subagents to call denied tools or poll in the background).
   - If upstream added or removed a `*/SKILL.md` ID, update the hidden-skills list in `agents/dev.md` and the table in `docs/reference/skills.md` (and note any added/removed IDs in the report).
6. **Validate:** Load `writing-for-agents` if adapting substantial new skill instructions, and check current OpenCode V2 docs via `opencode` before changing OpenCode-specific syntax. Run `npm run check` and `git diff --check`. Review the full diff under the synced directories to confirm zero dropped adaptations, broken relative links, secrets, or unrelated edits.
7. **Report:** Follow `workflow` Report: list synced Source IDs, upstream tree/commit SHA, files added/updated/removed, OpenCode V2 adaptations applied, check results, and confirm changes are local and uncommitted.

Target sources (empty updates all registered sources):
$ARGUMENTS
<!-- opencode:skill workflow -->
