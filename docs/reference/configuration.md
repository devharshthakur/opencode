# Configuration

What each setting in oc's config files does. For step-by-step changes, see
[Customize oc](../guides/customize).

## Files

| File | Tracked in Git | Purpose |
| :--- | :--- | :--- |
| `opencode.jsonc` | No | Your config: models, permissions, MCP servers. OpenCode reads this file. |
| `opencode.sample.jsonc` | Yes | The starting point you copy to `opencode.jsonc`. Uses only `{env:...}` references for keys. |
| `cli.json` | Yes | Terminal interface settings: theme, diffs, notifications, permission prompts. |
| `AGENTS.md` | Yes | Rules every agent follows, including the plain language rules for replies and documents. |
| `package.json` | Yes | The plugin dependency, config check and tests (`npm run check`), and docs site scripts. |

`service.json` is also ignored by Git. OpenCode writes it; don't edit or commit it.

The rest of this page describes `opencode.sample.jsonc` and `cli.json` as shipped.
For every available field, see
[OpenCode's config docs](https://opencode.ai/docs/config) and
[CLI settings](https://opencode.ai/docs/cli/config).

## `opencode.jsonc`

### Models

```jsonc
"model": "opencode-go/deepseek-v4.1-flash",
"providers": {
  "opencode-go": {
    "models": {
      "deepseek-v4.1-flash": { "settings": { "reasoningEffort": "max" } },
    },
  },
},
```

`model` is the default model for anything without its own. The `providers` entry
sets that model's default reasoning effort to `max`.

### Agents

```jsonc
"default_agent": "dev",
"agents": {
  "plan":    { "disabled": true },
  "build":   { "disabled": true },
  "general": { "disabled": true },
  "dev":     { "model": "opencode-go/deepseek-v4.1-flash#high" },
  // ...one entry per agent
},
```

New sessions start in `dev`. The `agents` section turns off OpenCode's built-in
`plan`, `build`, and `general` agents and gives every other agent its model. The
part after `#` is the reasoning level. The full list of agents and their default
models is in the [agent reference](./agents).

Commands use the session model. See [Commands](./commands).

### Permissions

```jsonc
"permissions": [
  { "action": "external_directory", "resource": "*", "effect": "ask" },
  { "action": "read", "resource": "*.env", "effect": "ask" },
  { "action": "read", "resource": "*.env.example", "effect": "allow" },
  // ...
],
```

These rules apply to every agent unless the agent's own file overrides them (`dev`
has no permission override and inherits these rules directly). The sample asks
before:

- touching files outside the project folder (except global skill directories
  `~/.config/opencode/skills`, `~/.agents/skills`, `~/.claude/skills` and system temp
  directories `/tmp`, `/var/tmp`, and macOS `/private/tmp`, `/private/var/tmp`,
  `/var/folders/*/*/T`);
- reading `.env` and `.env.*` files (`.env.example` is allowed);
- reading keys, certificates, SSH keys, and credential files such as `.netrc`,
  `.npmrc`, `.pypirc`, and `.aws/credentials`.

Each rule's `effect` is `allow`, `ask`, or `deny`. The shipped `cli.json` sets
`"session": { "permissions": "prompt" }` so `ask` rules prompt you in the terminal.

### Policies

```jsonc
"policies": [
  { "action": "tool.use", "resource": "read:*.env", "effect": "deny" },
  { "action": "tool.use", "resource": "read:*.env.*", "effect": "deny" },
  { "action": "tool.use", "resource": "read:*.env.example", "effect": "allow" },
  // ...keys, SSH, credentials, *service.json, and force-push flags
  { "action": "tool.use", "resource": "shell:git push --force*", "effect": "deny" },
],
```

`policies` (`tool.use`) run after agent permissions and saved approvals, hard-denying
matching calls across every agent (including `dev`) without prompting. The sample
blocks reading `.env`/key/SSH/credential/`*service.json` files (lifting
`*.env.example` with `allow`) and blocks `git push` with `--force` or `-f`.
`opencode.json*` stays denied in helper agents only so `dev` can edit OpenCode
configuration; see [Protected files](./agents#protected-files).

### Compaction

```jsonc
"compaction": {
  "auto": true,
  "background": true,
  "keep": { "tokens": 8000 },
  "buffer": "20%",
},
```

Compacts automatically when 20% of the model's window is left (`buffer: "20%"`), which
is 200,000 tokens with the [`context-budget` plugin](./plugins#context-budget). The
summary is written in the background and keeps about 8,000 tokens of recent messages.
See [Compaction](../concepts/compaction).

### Formatter and tool output

```jsonc
"formatter": true,
"tool_output": { "max_bytes": 32768 },
```

`formatter` runs OpenCode's built-in formatters after an edit when the project uses
one. The first edit to an unformatted file can produce a larger diff.

`tool_output.max_bytes` limits one text result to 32 KB. A longer result keeps its
start and end, and the full text is saved to a file the agent can read. Images aren't
affected.

### Warming and worktrees

```jsonc
"warming": false,
```

Set `"warming": true` in your local `opencode.jsonc` to keep prompt caches warm
across idle pauses (uses extra requests). `worktree.directory` is intentionally left
unset because OpenCode V2's default already isolates worktrees per project ID outside
your checkout.

### Todo list

```jsonc
"experimental": { "todo": true },
```

Gives agents the todo list they use to show progress through a plan.

### Shell

```jsonc
"shell": "zsh",
```

The shell used for the terminal and shell commands. Change it if you don't use zsh.

### MCP servers

Only Context7 is enabled. The rest are ready to switch on with
`"disabled": false`.

| Server | Type | Enabled | Key |
| :--- | :--- | :--- | :--- |
| `context7` | Remote | Yes | `CONTEXT7_API_KEY` |
| `github` | Remote | No | `GITHUB_MCP_TOKEN` |
| `aws-mcp` | Local (`uvx`) | No | |
| `gcloud`, `gcloud-backupdr`, `gcloud-observability`, `gcloud-storage` | Local (`vpx`) | No | |
| `chrome-devtools` | Local (`vpx`) | No | |
| `homebrew` | Local (`brew`) | No | |
| `canva` | Local (`vpx`) | No | |
| `linkedin` | Local (`uvx`) | No | |
| `vercel`, `notion`, `cloudflare-api`, `kite` | Remote | No | |

`chrome-devtools` is the server the Chrome DevTools [skills](./skills#tool-skills)
use. Servers without a key column entry handle sign-in themselves or use your
existing local credentials; check each server's own docs before enabling it.

Keys come from environment variables through `{env:NAME}`, so the sample stores
none. For remote servers that sign in through the browser, run `/mcps` in
OpenCode and pick the server. See
[OpenCode's MCP docs](https://opencode.ai/docs/mcp-servers).

## `cli.json`

Notable shipped settings:

| Setting | Value | Effect |
| :--- | :--- | :--- |
| `theme` | `system`, dark | Follows the terminal theme in dark mode. |
| `session.sidebar` | `hide` | Hides the session sidebar. |
| `session.submit_scroll` | `keep` | Keeps your scroll position when you send a prompt. |
| `session.permissions` | `prompt` | Prompts for approval on `ask` permission rules. |
| `session.verbosity` | `low` | Summarizes each run of tools and thoughts in the transcript. |
| `session.thinking` | `hide` | Hides model reasoning. |
| `session.tps` | `true` | Shows output tokens per second. |
| `diffs.source` | `working` | Defaults `/diff` to staged, unstaged, and untracked local changes. |
| `diffs.view` | `unified` | Shows diffs in one column. |
| `diffs.single` | `true` | Shows one file's changes at a time. |
| `prompt.paste` | `full` | Shows pasted text in full instead of a placeholder. |
| `prompt.hints` | `false` | Hides shortcut hints below the composer. |
| `tabs.mode` | `off` | Hides the session tab strip. |
| `attention` | on, volume 0.8 | Notifications and sounds when a session needs you. |
| `highlights` | `false` | Stops auto-opening release highlights after updates. |
| `experimental` | `session-find`, `compaction_fold` | Enables `/find` (`<leader>f`) message search and one-line foldable compaction summaries. |
| `terminal.copy` | `select` | Copies text as soon as you select it. |
| `leader.timeout` | `2750` | Milliseconds to wait after the leader key. |

`cli.json` is global only; there's no per-project version.
