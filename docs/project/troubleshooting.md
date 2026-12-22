# Troubleshooting

Common problems and how to fix them. If yours isn't here, also check
[OpenCode's troubleshooting guide](https://opencode.ai/docs/troubleshooting).

## Commands don't appear

oc's commands only load from `~/.config/opencode`. Check that the repository is
cloned there, not in a subfolder:

```sh
ls ~/.config/opencode/commands
```

Then run `/reload` in OpenCode.

## "Model not found" or provider errors

The sample assigns models you may not have access to. Open `opencode.jsonc` and
replace each model under `agents` with one you can use.

## Context7 errors on every request

Context7 is enabled in the sample and needs a key. Set `CONTEXT7_API_KEY` in your
shell profile, or set `"disabled": true` for `context7` in `opencode.jsonc`. If a
new key isn't picked up, restart the background service with
`opencode service restart`.

## The session isn't using `dev`

Press <kbd>Shift</kbd>+<kbd>Tab</kbd> to switch agents, or pick `dev` from the agent
list. To make it the default, check that `opencode.jsonc` has
`"default_agent": "dev"`.

## Approval doesn't do anything

- The ID must match the latest pending gate. After a revision, `approve r1` no
  longer works; use the new ID, such as `approve r2`.
- `/approve` without an ID works only when exactly one gate is pending.
- `approve r1 :brief` works only on plan gates.
- If the plan was summarized away before you approved it, ask oc to show the plan again.
  Files stay locked until an approval matches a plan in the conversation.

oc says which gate is pending when an approval doesn't match. See
[Approval gates](../concepts/approval-gates).

## oc forgot the command it was following

After a long session, check that `~/.config/opencode/plugins` contains
`skill-attach.ts`. If it's there, look for `skill-attach:` errors in OpenCode's
log:

```sh
grep skill-attach ~/.local/share/opencode/log/opencode.log
```

Running the command again re-pins its skills.

## `/gh` fails

- Install the GitHub CLI and sign in: `gh auth login`.
- If `/pr` is no longer found, use `/gh open a PR` instead.
- If PR delivery stops because the branch didn't start from `main`, name the right
  base, such as `/gh open a PR into dev`.
- If it reports merge commits, rebase or ask it to allow merge commits.
- If it asks which repository to use, pass `:repo=owner/name` or run
  `gh repo set-default`.

See [Commit and open a PR](../guides/commit-and-pr#branch-rules).

## Replies are too short, or in the wrong language

Start a message with `stop caveman` or `normal mode` for full sentences. For
another language, ask for it explicitly; see
[Plugins](../reference/plugins#english-output).

## OpenCode seems stuck

Check the background service, and restart it only if it's unhealthy:

```sh
opencode service status
opencode service restart
```

Config changes don't need a restart. OpenCode reloads them when you save.

## Validate config and build the docs site locally

```sh
cd ~/.config/opencode
npm install
npm run check
npm run docs:dev
```

The site opens at `http://localhost:5173/opencode/`.

For a Dockerized preview instead, run `npm run docs:docker`; the site opens at
`http://localhost:4173/opencode/`.
