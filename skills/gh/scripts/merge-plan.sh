#!/bin/sh
# Decide how /gh would merge a pull request, and what it may delete afterwards.
# Usage: sh merge-plan.sh :repo=<owner>/<name> :pr=<N> [:method=rebase|merge|squash]
#        (checkout as workdir for the local-branch facts, if any)
# Output: the item.sh facts for the PR, then merge facts, "BLOCKER: ..." lines, and
# "result: ready|blocked". Exit: 0 ready, 3 blocked, 2 usage error. Read-only.
set -u
set -f
SYNTAX='merge-plan.sh :repo=<owner>/<name> :pr=<N> [:method=rebase|merge|squash]'
here=$(dirname "$0")
. "$here/lib.sh"

repo=''; pr=''; method=''
for token in "$@"; do
  case $token in
    :repo=*)
      [ -z "$repo" ] || usage "duplicate :repo"
      repo=${token#:repo=}; valid_repo "$repo" || usage "invalid :repo (expected owner/name)" ;;
    :pr=*)
      [ -z "$pr" ] || usage "duplicate :pr"
      pr=${token#:pr=}; valid_num "$pr" || usage "invalid :pr number" ;;
    :method=*)
      [ -z "$method" ] || usage "duplicate :method"
      method=${token#:method=}
      case $method in rebase|merge|squash) ;; *) usage "invalid :method" ;; esac ;;
    *) usage "unknown argument" ;;
  esac
done
[ -n "$repo" ] || usage "missing :repo"
[ -n "$pr" ] || usage "missing :pr"

facts=$(sh "$here/item.sh" ":repo=$repo" ":pr=$pr")
status=$?
printf '%s\n' "$facts" | sed '/^result: /d; /^digest: /d'
[ "$status" -eq 0 ] || { out result blocked; exit 3; }
fact() { printf '%s\n' "$facts" | sed -n "s/^$1: //p" | sed -n 1p; }

require_login
gh_try repo_facts repo view "$repo" --json viewerPermission,mergeCommitAllowed,rebaseMergeAllowed,squashMergeAllowed \
  --jq '"\(.viewerPermission // "NONE") \([(if .mergeCommitAllowed then "merge" else empty end), (if .rebaseMergeAllowed then "rebase" else empty end), (if .squashMergeAllowed then "squash" else empty end)] | join(","))"' ||
  { block "cannot read $repo ($GH_ERR)"; finish; }
permission=${repo_facts%% *}; allowed=${repo_facts#* }
out viewer_permission "$permission"
out allowed_methods "${allowed:-none}"
allows() { case ",$allowed," in *",$1,"*) return 0 ;; esac; return 1; }

# --- Method -----------------------------------------------------------------
commits=$(fact commits)
if [ -n "$method" ]; then
  allows "$method" && out method "$method (explicit)" || block "method '$method' is not allowed in $repo (allowed: ${allowed:-none})"
else
  if [ "$commits" = 1 ]; then preferred=rebase; why='1 commit'; else preferred=merge; why="$commits commits"; fi
  chosen=''
  for m in $preferred merge rebase squash; do allows "$m" && { chosen=$m; break; }; done
  if [ -z "$chosen" ]; then
    block "no merge method is allowed in $repo"
  elif [ "$chosen" = "$preferred" ]; then
    out method "$chosen (default for $why)"
  else
    out method "$chosen (fallback: $preferred is not allowed; $why)"
  fi
fi
out match_head_commit "$(fact head_sha)"

# --- Blockers -----------------------------------------------------------------
case $permission in ADMIN|MAINTAIN|WRITE) ;; *) block "viewer permission $permission cannot merge" ;; esac
open=yes
case $(fact merged) in
  yes*) block "PR is already merged"; open=no ;;
  *) [ "$(fact state)" = open ] || { block "PR is $(fact state)"; open=no; } ;;
esac
# Mergeability, review, and check facts only matter for an open PR.
if [ "$open" = yes ]; then
  [ "$(fact draft)" = no ] || block "PR is a draft; mark it ready first"
  case $(fact mergeable) in
    CONFLICTING) block "PR has merge conflicts" ;;
    UNKNOWN) block "GitHub is still computing mergeability; rerun shortly" ;;
  esac
  case $(fact review_decision) in
    REVIEW_REQUIRED) block "required review approval is missing" ;;
    CHANGES_REQUESTED) block "changes were requested by a reviewer" ;;
  esac
  checks=$(fact required_checks)
  case $checks in
    *fail=*|*cancel=*) block "required checks failing: $checks" ;;
    *pending=*) block "required checks still pending: $checks" ;;
    unknown*) block "required check state unknown: $checks" ;;
  esac
  case $(fact merge_state) in
    BEHIND) out merge_state_note "head is behind base; the repository may require an update first (gh pr update-branch)" ;;
    BLOCKED) out merge_state_note "GitHub reports BLOCKED (rules, reviews, or checks); see blockers" ;;
  esac
fi

# --- Branch deletion ----------------------------------------------------------
head=$(fact head); head_branch=${head#*:}
head_repo=$(fact head_repo)
if [ "$(fact head_is_mine)" != yes ]; then
  out remote_branch_delete "no (head lives in $head_repo, not yours)"
else
  gh_try head_default repo view "$head_repo" --json defaultBranchRef --jq .defaultBranchRef.name || head_default=''
  if [ "$head_branch" = "$head_default" ]; then
    out remote_branch_delete "no ($head_branch is the default branch of $head_repo)"
  elif gh_try _ref api "repos/$head_repo/git/ref/heads/$head_branch" --jq .ref; then
    out remote_branch_delete "yes ($head_repo:$head_branch)"
  else
    case $GH_ERR in
      *404*|*"Not Found"*) out remote_branch_delete "no ($head_repo:$head_branch no longer exists)" ;;
      *) out remote_branch_delete "unknown (cannot read $head_repo:$head_branch: $GH_ERR)" ;;
    esac
  fi
fi

if ! root=$(git_read rev-parse --show-toplevel 2>/dev/null); then
  out local_branch_delete "no (not in a checkout)"
elif ! tip=$(git_read -C "$root" rev-parse --verify --quiet "refs/heads/$head_branch" 2>/dev/null); then
  out local_branch_delete "no (no local branch $head_branch)"
else
  current=$(git_read -C "$root" symbolic-ref --quiet --short HEAD 2>/dev/null || true)
  dirty=$(git_read -C "$root" status --porcelain=v1 --untracked-files=all 2>/dev/null | wc -l | tr -d ' ')
  if [ "$tip" != "$(fact head_sha)" ]; then
    out local_branch_delete "no (local $head_branch is at $(printf %.7s "$tip"), PR head differs)"
  elif [ "$dirty" -gt 0 ]; then
    out local_branch_delete "no (working tree has $dirty uncommitted paths)"
  elif [ "$current" = "$head_branch" ]; then
    out local_branch_delete "yes (switch to $(fact base) first; $head_branch is checked out)"
  else
    out local_branch_delete "yes ($head_branch matches the PR head)"
  fi
fi
out digest "$(fact digest)"
finish
