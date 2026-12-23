# oc

**Plan first. Build second. Ship when you say so.**

A ready-made [OpenCode](https://opencode.ai) setup with planning, review, and
delivery workflows. oc plans before it changes anything, waits for your approval,
and keeps building, committing, and publishing as separate steps you control.

[![Release](https://img.shields.io/github/v/release/devharshthakur/opencode?include_prereleases&style=flat-square)](https://github.com/devharshthakur/opencode/releases)
[![Documentation](https://img.shields.io/badge/docs-oc-4f46e5?style=flat-square)](https://devharshthakur.github.io/opencode/)
[![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

## Quick start

oc is a global OpenCode configuration. It lives in `~/.config/opencode` and applies
to every project.

You need [OpenCode V2](https://opencode.ai/docs/), Git, and an account with a model provider OpenCode supports.

> [!NOTE]
> If `~/.config/opencode` already exists, back up its files first. Clone needs a
> missing or empty target. See [Install](https://devharshthakur.github.io/opencode/introduction/install)
> to merge by hand.

```sh
git clone https://github.com/devharshthakur/opencode.git ~/.config/opencode
cd ~/.config/opencode
cp -i opencode.sample.jsonc opencode.jsonc
```

Open `opencode.jsonc`, replace any model you can't access, then start `opencode` in
a project. The [install guide](https://devharshthakur.github.io/opencode/introduction/install)
covers API keys and a first check.

> [!WARNING]
> The sample's `explore` model is not zero-data-retention. Global `policies`
> hard-deny secret reads and force-pushing, and `cli.json` prompts on `ask` rules,
> but unlocked `dev` sessions can still edit project files and run shell commands.
> Review
> [Configuration](https://devharshthakur.github.io/opencode/reference/configuration)
> before working on private code.

## Documentation

- [Why oc](https://devharshthakur.github.io/opencode/introduction/why-oc)
- [Your first task](https://devharshthakur.github.io/opencode/introduction/first-task)
- [Guides](https://devharshthakur.github.io/opencode/guides/)
- [Command reference](https://devharshthakur.github.io/opencode/reference/commands)
- [Changelog](https://devharshthakur.github.io/opencode/project/changelog)

## License

[MIT](LICENSE) © Harsh Thakur
