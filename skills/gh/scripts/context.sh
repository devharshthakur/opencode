#!/bin/sh
# Resolve the /gh target repository and the facts every operation needs.
# Usage: sh context.sh [:repo=<owner>/<name>]   (checkout as workdir, if any)
# Output: "key: value" lines, "BLOCKER: ..." lines, then "result: ready|blocked".
# Exit: 0 ready, 3 blocked, 2 usage error. Read-only gh and git queries only.
set -u
set -f
SYNTAX='context.sh [:repo=<owner>/<name>]'
. "$(dirname "$0")/lib.sh"

repo=''
for token in "$@"; do
  case $token in
    :repo=*)
      [ -z "$repo" ] || usage "duplicate :repo"
      repo=${token#:repo=}
      valid_repo "$repo" || usage "invalid :repo (expected owner/name)"
      ;;
    *) usage "unknown argument" ;;
  esac
done

require_login
out auth_user "$me"

# GitHub owner/name from a remote URL, or empty for non-GitHub hosts.
github_slug() {
  printf '%s\n' "$1" | sed -n \
    -e 's#^git@github\.com:\([^/]*/[^/]*\)$#\1#p' \
    -e 's#^ssh://git@github\.com/\([^/]*/[^/]*\)$#\1#p' \
    -e 's#^https://\([^@/]*@\)\{0,1\}github\.com/\([^/]*/[^/]*\)$#\2#p' |
    sed 's#\.git$##' | sed -n 1p
}

source=''
origin_slug=''; upstream_slug=''
if root=$(git_read rev-parse --show-toplevel 2>/dev/null); then
  cd "$root" || exit 1
  out checkout "$root"
  for name in $(git_read remote 2>/dev/null); do
    url=$(git_read remote get-url "$name" 2>/dev/null || true)
    slug=$(github_slug "$url")
    out remote "$name -> ${slug:-non-GitHub URL}"
    [ "$name" = origin ] && origin_slug=$slug
    [ "$name" = upstream ] && upstream_slug=$slug
  done
  default=$(gh repo set-default --view 2>/dev/null | sed -n 1p)
  out gh_default "${default:-not set}"
else
  out checkout none
  default=''
fi

if [ -n "$repo" ]; then
  source=explicit
elif [ -n "$default" ]; then
  repo=$default; source='gh default'
elif [ -n "$origin_slug" ] && [ -n "$upstream_slug" ] && [ "$origin_slug" != "$upstream_slug" ]; then
  block "origin ($origin_slug) and upstream ($upstream_slug) differ and no gh default is set; ask which to use, then pass :repo=<owner>/<name> or run gh repo set-default"
  finish
elif [ -n "${root:-}" ]; then
  gh_try repo repo view --json nameWithOwner --jq .nameWithOwner ||
    { block "gh could not resolve a repository here ($GH_ERR); pass :repo=<owner>/<name>"; finish; }
  source='gh resolution'
else
  block "not in a checkout and no :repo given; pass :repo=<owner>/<name>"
  finish
fi

fields=nameWithOwner,owner,isFork,parent,viewerPermission,defaultBranchRef,mergeCommitAllowed,rebaseMergeAllowed,squashMergeAllowed,isArchived,visibility,hasIssuesEnabled,deleteBranchOnMerge
filter="$JQ_DEFS"'
"repo: \(.nameWithOwner) ('"$source"')",
"owner_is_me: \(if .owner.login == "'"$me"'" then "yes" else "no" end)",
"visibility: \(.visibility | ascii_downcase)",
"archived: \(if .isArchived then "yes" else "no" end)",
"fork_of: \(if .isFork and .parent then "\(.parent.owner.login)/\(.parent.name)" else "none" end)",
"viewer_permission: \(.viewerPermission // "NONE")",
"default_branch: \(.defaultBranchRef.name // "none")",
"merge_methods: \([(if .mergeCommitAllowed then "merge" else empty end), (if .rebaseMergeAllowed then "rebase" else empty end), (if .squashMergeAllowed then "squash" else empty end)] | join(","))",
"issues_enabled: \(if .hasIssuesEnabled then "yes" else "no" end)",
"delete_branch_on_merge: \(if .deleteBranchOnMerge then "yes" else "no" end)"'
gh_try facts repo view "$repo" --json "$fields" --jq "$filter" ||
  { block "cannot read $repo ($GH_ERR)"; finish; }
printf '%s\n' "$facts"
finish
