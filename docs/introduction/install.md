# Install

This page takes you from nothing to a working oc setup in about five minutes.

## Before you start

You need:

- macOS or Linux;
- [OpenCode V2](https://opencode.ai/docs/) and Git;
- an account with at least one model provider that OpenCode supports.

::: warning oc is a global configuration
It goes in `~/.config/opencode` and applies to every project you open. Don't clone
it inside a project. If you already have files in `~/.config/opencode`, back them up
first and merge what you need by hand.
:::

## 1. Clone the repository

```sh
git clone https://github.com/devharshthakur/opencode.git ~/.config/opencode
cd ~/.config/opencode
```

## 2. Create your local config

oc ships a sample config. Copy it to the file OpenCode reads:

```sh
cp -i opencode.sample.jsonc opencode.jsonc
```

`opencode.jsonc` is ignored by Git, so your personal settings and keys never get
committed. The `-i` flag stops `cp` from overwriting a config you already have.

## 3. Choose your models

Open `opencode.jsonc`. The `agents` section assigns a model to each agent, for
example:

```jsonc
"dev": { "model": "opencode-go/deepseek-v4.1-flash#high" },
```

Replace any model you can't access with one you can. The part after `#` is the
reasoning level. See [Customize oc](/guides/customize#models) for what each agent
does and which models suit it.

::: warning Data retention
The sample assigns `explore` to a Contributor model, which is not
zero-data-retention: your prompts may be used for training. Pick another model
before working on private code.
:::

::: tip Permission prompts and policies
The shipped `cli.json` sets `"permissions": "prompt"`, so `ask` rules prompt you in
the terminal. Global `policies` in `opencode.sample.jsonc` also hard-deny reading
`.env`, key, SSH, credential, and `*service.json` files (except `*.env.example`) plus
`git push` force flags across every agent. See
[Policies](/reference/configuration#policies).
:::

## 4. Add API keys

Context7, a documentation search service, is enabled in the sample. Give it a key
in your shell profile, or disable it in `opencode.jsonc`:

```sh
export CONTEXT7_API_KEY="your-key"
```

Every other MCP server in the sample starts disabled. Turn on the ones you want
later.

## 5. Check that it works

Open any project in a terminal and start OpenCode:

```sh
cd ~/code/my-project
opencode
```

In the new session, make sure the agent is `dev`, then pick a model with `/models`.
Now ask for a plan you won't approve:

```text
/plan Add a short project overview to the README
```

You should see a clarifying question or a numbered plan ending in `Gate: plan r1`.
No files change. If something goes wrong, see
[Troubleshooting](/project/troubleshooting).

## Updating

```sh
cd ~/.config/opencode
git pull
```

OpenCode reloads changed config automatically. Your `opencode.jsonc` isn't touched
by updates; compare it with `opencode.sample.jsonc` after a release to pick up new
settings.

## Next steps

Follow [Your first task](./first-task) to go from plan to finished change.
