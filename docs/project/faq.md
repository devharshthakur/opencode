# FAQ

## Is oc a fork of OpenCode?

No. oc is a configuration for [OpenCode](https://opencode.ai): agents, commands,
skills, and three small plugins. OpenCode itself is unchanged, and you update it
separately.

## Does it work in every project?

Yes. oc lives in `~/.config/opencode`, so it applies everywhere. A project can add
its own commands and skills in its `.opencode/` folder, and those sit alongside
oc's.

## Will it commit or push without asking?

No. Only three commands commit: `/commit`, `/commit:auto`, and `/gh`. Only `/gh`
pushes, and only after you approve its GitHub gate. Every other command leaves its changes uncommitted in your working tree.
See [Commit and open a PR](../guides/commit-and-pr).

## Can it change files without asking?

`/plan`, `/fix`, `/improve`, and `/setup` change nothing until you approve.
`/quick`, `/fix:quick`, and `/build` (for a plan you supply) change files straight
away; that's what they're for.
`/ask` and `/discuss` are read-only. See
[Choosing a command](../guides/).

## Is it safe to let it run unattended?

Be careful. Although the shipped `cli.json` prompts on `ask` rules, global `policies`
hard-deny secret reads and force-pushing across every agent, and `/ask`, `/discuss`,
`/plan`, `/improve`, `/setup`, and `/fix` enforce write and worker locks until
approval, an unlocked `dev` session (or `/quick`) can still edit project files and
run shell commands. Review permissions and policies before unattended runs; see
[Configuration](../reference/configuration#policies).

## Can I change how replies are written?

Yes. Replies follow the plain language rules in `AGENTS.md`: the answer comes first,
in familiar words and short, complete sentences. Edit those rules to change it. See
[Customize oc](../guides/customize#reply-style).

## Why do helpers use a different model from the one I picked?

Commands use the model you pick with `/models`. Helper agents use the models
assigned to them under `agents` in `opencode.jsonc`, so a search, review, or
implementation step can run on a different model from your session. Change those
in `opencode.jsonc`. See [Agents](../reference/agents).

## Which models do I need?

Any models OpenCode supports. The sample uses the `opencode-go` provider, but you
can assign any model to any agent. See
[Customize oc](../guides/customize#models).

## Does my code leave my machine?

Your prompts and the files the agent reads go to the model provider you choose,
as with any OpenCode setup. The sample's `explore` model is not
zero-data-retention, so change it before working on private code. Enabled MCP
servers, such as Context7, receive the queries sent to them.

## Can I use oc alongside my own OpenCode config?

Yes, but you have to merge by hand. Back up your current `~/.config/opencode`,
install oc, then copy your settings into `opencode.jsonc` and your own commands and
skills into their folders. See [Install](../introduction/install).

## Why does oc always reply in English?

The `english-output` plugin asks for English output. Text you wrote in another
language is kept as it is, and oc switches language when you ask it to. See
[Plugins](../reference/plugins#english-output).

## How do I update?

Run `git pull` in `~/.config/opencode`. Then compare your `opencode.jsonc` with
`opencode.sample.jsonc` for new settings, and read the [Changelog](./changelog).
