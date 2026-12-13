# Operation tiers

The single classification for `/gh`. Anything not listed is **gated**. A write to
two or more items is gated even when each item alone is additive. "Own" means the
authenticated user authored the item or owns the repository or fork. Pass `--repo`
on every write; prefer `--json` for reads. Command forms match `gh` 2.106; check
`gh <command> --help` when a flag is uncertain.

## Read: run freely

| Area | Command forms |
| :--- | :--- |
| Issues | `gh issue list`, `view`, `status` |
| Pull requests | `gh pr list`, `view`, `status`, `diff`, `checks` |
| Releases | `gh release list`, `view`, `download` (into the approved temp root or a path the user named) |
| Actions | `gh run list`, `view` (`--log-failed`), `watch`; `gh workflow list`, `view` |
| Repos | `gh repo view`, `list`, `read-file`, `read-dir`; `gh label list`; `gh secret list`; `gh variable list` |
| Triage | `gh status`, `gh search issues/prs/repos/code/commits`, `gh api notifications` |

## Additive: preview, then run (single item, explicitly requested)

| Area | Operations |
| :--- | :--- |
| Issues | `gh issue create`; `comment`; `edit` own issue, or labels/assignees/milestone on one issue; `close`/`reopen` own issue (`--reason`, `--duplicate-of`); `develop` (create linked branch) |
| Pull requests | `gh pr comment`; `review` (`--comment`, `--approve`, `--request-changes`); `edit` own PR or reviewers/labels/assignees on one PR; `ready` and `ready --undo` on own PR; `close`/`reopen` own PR; `checkout` (preserve dirty work: stop if it would overwrite changes) |
| Releases | `gh release create --draft`; `edit` of a draft release; `upload` to a draft |
| Actions | `gh run rerun` (`--failed`), `gh run cancel` |
| Repos and forks | `gh repo fork` (in a clone, always pass `--remote-name` with an unused name, or `--remote=false`: the default renames `origin` to `upstream`); `gh repo clone`; `git remote add` with a new name; `gh repo sync` of own fork without `--force`; `gh label create`; milestone create through `gh api` |

## Gated: `github g<N>`, may be batched

| Area | Operations |
| :--- | :--- |
| Any | Writes to two or more items; editing or hiding others' content |
| Issues | Close, reopen, lock, unlock, pin, unpin, or transfer others' issues; `gh issue edit` of others' title or body |
| Pull requests | `gh pr merge` (see [merging rules](merging.md)), `--auto` and `--disable-auto`; close or reopen others' PRs; `gh pr lock`/`unlock`; `gh pr update-branch` (with `--rebase` it rewrites the head); `gh pr revert`; PR delivery from local work (see [PR delivery](pr-delivery.md)) |
| Releases | Publish (`gh release create` without `--draft`, or `edit --draft=false`); `edit` of a published release; `gh release delete`, `delete-asset`; tag deletion |
| Actions | `gh workflow run` (may deploy), `enable`, `disable` |
| Repos | `gh repo create`, `edit` (settings other than visibility), `rename`, `unarchive`, `autolink`; `gh label edit`; renaming or changing existing remotes (`git remote rename`/`set-url`); deleting branches |

## Irreversible: one operation per gate, never batched

Each gate adds a `Consequences:` line, and the target is re-read right before running.

| Operation | Command forms |
| :--- | :--- |
| Repository delete, archive, transfer | `gh repo delete`, `gh repo archive`, transfer through `gh api` |
| Visibility change | `gh repo edit --visibility ... --accept-visibility-change-consequences` |
| Force-push or hard reset | `git push --force-with-lease` (never bare `--force`), `gh repo sync --force` |
| Admin bypass | `gh pr merge --admin` |
| Protection and rulesets | Branch protection and rulesets through `gh api` |
| Secrets and variables | `gh secret set`/`delete`, `gh variable set`/`delete` (values via stdin or file, never echoed) |
| Access | Collaborators, teams, and deploy keys (`gh repo deploy-key`, `gh api`) |
| Permanent deletion | `gh issue delete`, comment deletion, `gh run delete`, `gh label delete` |
