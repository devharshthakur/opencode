#!/bin/sh
# Snapshot issues and pull requests for /gh previews, gates, and re-verification.
# Usage: sh item.sh :repo=<owner>/<name> (:issue=<N> | :pr=<N>)...
# Output: one "## <kind> <N>" block of "key: value" lines per item, each ending in
# "digest: <hash>", then "BLOCKER: ..." lines and "result: ready|blocked".
# Exit: 0 ready, 3 blocked, 2 usage error. Read-only gh queries only.
set -u
set -f
SYNTAX='item.sh :repo=<owner>/<name> (:issue=<N> | :pr=<N>)...'
. "$(dirname "$0")/lib.sh"

repo=''; items=''
for token in "$@"; do
  case $token in
    :repo=*)
      [ -z "$repo" ] || usage "duplicate :repo"
      repo=${token#:repo=}
      valid_repo "$repo" || usage "invalid :repo (expected owner/name)"
      ;;
    :issue=*|:pr=*)
      kind=${token%%=*}; kind=${kind#:}; n=${token#*=}
      valid_num "$n" || usage "invalid :$kind number"
      case " $items " in *" $kind=$n "*) usage "duplicate :$kind=$n" ;; esac
      items="$items $kind=$n"
      ;;
    *) usage "unknown argument" ;;
  esac
done
[ -n "$repo" ] || usage "missing :repo"
[ -n "$items" ] || usage "missing :issue or :pr"

require_login

# Fields shared by issues and PRs (REST issue view). Digest input comes first,
# one canonical line, so the digest ignores display formatting.
common_filter="$JQ_DEFS"'
([.labels[].name] | sort | join(",")) as $labels |
([.assignees[].login] | sort | join(",")) as $assignees |
"digest_input: \([.state, (.state_reason // ""), .title, $labels, $assignees, (.milestone.title // ""), .locked, .updated_at] | tojson)",
"is_pr: \(if .pull_request then "yes" else "no" end)",
"url: \(.html_url)",
"title: \(.title | t(120))",
"state: \(.state)\(if .state_reason then " (\(.state_reason))" else "" end)",
"author: \(.user.login)",
"author_is_me: \(if .user.login == "'"$me"'" then "yes" else "no" end)",
"labels: \(if $labels == "" then "none" else $labels end)",
"assignees: \(if $assignees == "" then "none" else $assignees end)",
"milestone: \(.milestone.title // "none")",
"locked: \(if .locked then "yes" else "no" end)",
"comments: \(.comments)",
"updated_at: \(.updated_at)"'

pr_filter="$JQ_DEFS"'
"digest_input: \([.headRefOid, .baseRefName, .isDraft, .reviewDecision] | tojson)",
"merged: \(if .mergedAt then "yes (\(.mergedAt))" else "no" end)",
"draft: \(if .isDraft then "yes" else "no" end)",
"base: \(.baseRefName)",
"head: \(.headRepositoryOwner.login):\(.headRefName)",
"head_repo: \(.headRepositoryOwner.login)/\(.headRepository.name // "unknown")",
"head_is_mine: \(if .headRepositoryOwner.login == "'"$me"'" then "yes" else "no" end)",
"cross_repo: \(if .isCrossRepository then "yes" else "no" end)",
"head_sha: \(.headRefOid)",
"commits: \(.commits | length)",
"mergeable: \(.mergeable)",
"merge_state: \(.mergeStateStatus)",
"review_decision: \(if (.reviewDecision // "") == "" then "none" else .reviewDecision end)"'

for item in $items; do
  kind=${item%%=*}; n=${item#*=}
  printf '## %s %s\n' "$kind" "$n"
  if ! gh_try common api "repos/$repo/issues/$n" --jq "$common_filter"; then
    block "$kind $n not readable in $repo ($GH_ERR)"; continue
  fi
  is_pr=$(printf '%s\n' "$common" | sed -n 's/^is_pr: //p')
  if [ "$kind" = issue ] && [ "$is_pr" = yes ]; then
    block "#$n in $repo is a pull request; use :pr=$n"; continue
  fi
  if [ "$kind" = pr ] && [ "$is_pr" = no ]; then
    block "#$n in $repo is an issue; use :issue=$n"; continue
  fi
  dinput=$(printf '%s\n' "$common" | sed -n 's/^digest_input: //p')
  printf '%s\n' "$common" | sed '/^digest_input: /d; /^is_pr: /d'
  if [ "$kind" = pr ]; then
    fields=mergedAt,isDraft,baseRefName,headRefName,headRefOid,headRepository,headRepositoryOwner,isCrossRepository,commits,mergeable,mergeStateStatus,reviewDecision
    if ! gh_try pr pr view "$n" --repo "$repo" --json "$fields" --jq "$pr_filter"; then
      block "pr $n details not readable ($GH_ERR)"; continue
    fi
    dinput="$dinput$(printf '%s\n' "$pr" | sed -n 's/^digest_input: //p')"
    printf '%s\n' "$pr" | sed '/^digest_input: /d'
    # gh pr checks exits non-zero for pending, failing, or absent checks; read stdout anyway.
    if gh_try checks pr checks "$n" --repo "$repo" --required --json bucket \
      --jq 'group_by(.bucket) | map("\(.[0].bucket)=\(length)") | join(" ")' || [ -n "$checks" ]; then
      out required_checks "${checks:-none reported}"
    else
      case $GH_ERR in
        *"no checks reported"*|*"no required checks"*) out required_checks "none reported" ;;
        *) out required_checks "unknown ($GH_ERR)" ;;
      esac
    fi
  fi
  out digest "$(digest "$dinput")"
done
finish
