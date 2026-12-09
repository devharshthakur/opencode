# Configuration

What each setting in oc's config files does. For step-by-step changes, see
[Customize oc](../guides/customize).

## Files

| File | Tracked in Git | Purpose |
| :--- | :--- | :--- |
| `opencode.jsonc` | No | Your config: models, permissions, MCP servers. OpenCode reads this file. |
| `opencode.sample.jsonc` | Yes | The starting point you copy to `opencode.jsonc`. Uses only `{env:...}` references for keys. |
| `cli.json` | Yes | Terminal interface settings: theme, diffs, notifications, permission prompts. |
| `AGENTS.md` | Yes | Rules every agent follows. |
| `package.json` | Yes | The plugin dependency and the docs site scripts. |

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

These rules apply to every agent unless the agent's own file overrides them. The
sample asks before:

- touching files outside the project folder;
- reading `.env` and `.env.*` files (`.env.example` is allowed);
- reading keys, certificates, SSH keys, and credential files such as `.netrc`,
  `.npmrc`, `.pypirc`, and `.aws/credentials`.

Each rule's `effect` is `allow`, `ask`, or `deny`. The read-only helpers deny these
files outright; see [Protected files](./agents#protected-files).

::: danger Permission prompts are auto-accepted
The shipped `cli.json` sets `"permissions": "autoaccept"`, which accepts every
`ask` automatically in the terminal interface. With it, the rules above never stop
an agent; `deny` rules still apply. Set it to `"prompt"` to approve each request
yourself:

```json
"session": { "permissions": "prompt" }
```
:::

### Compaction

```jsonc
"compaction": { "auto": false, "background": false, "keep": { "tokens": 0 } },
```

OpenCode's automatic compaction is off because the `skill-attach` plugin triggers it
instead, and no recent conversation is kept next to the summary. See
[Compaction](../concepts/compaction).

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
| `theme` | `opencode-classic`, dark | Uses the OpenCode Classic theme in dark mode. |
| `session.sidebar` | `hide` | Hides the session sidebar. |
| `session.permissions` | `autoaccept` | Accepts every permission request automatically. See the warning above. |
| `session.thinking` | `hide` | Hides model reasoning. |
| `session.tps` | `true` | Shows output tokens per second. |
| `diffs.view` | `unified` | Shows diffs in one column. |
| `diffs.single` | `true` | Shows one file's changes at a time. |
| `prompt.paste` | `full` | Shows pasted text in full instead of a placeholder. |
| `tabs.mode` | `off` | Hides the session tab strip. |
| `attention` | on, volume 0.7 | Notifications and sounds when a session needs you. |
| `terminal.copy` | `select` | Copies text as soon as you select it. |
| `leader.timeout` | `2750` | Milliseconds to wait after the leader key. |

`cli.json` is global only; there's no per-project version.
