#!/bin/sh
# Gather the contribution rules /gh must read before writing to a repository.
# Usage: sh contrib.sh :repo=<owner>/<name> [:query=<text>]
# Output: guideline paths, template names, AI-policy "path:line: excerpt" hits (max 5),
# possible duplicates for :query (max 5), "BLOCKER: ..." lines, "result: ready|blocked".
# Exit: 0 ready, 3 blocked, 2 usage error. Read-only gh queries only.
set -u
set -f
SYNTAX='contrib.sh :repo=<owner>/<name> [:query=<text>]'
. "$(dirname "$0")/lib.sh"

repo=''; query=''; have_query=no
for token in "$@"; do
  case $token in
    :repo=*)
      [ -z "$repo" ] || usage "duplicate :repo"
      repo=${token#:repo=}; valid_repo "$repo" || usage "invalid :repo (expected owner/name)" ;;
    :query=*)
      [ "$have_query" = no ] || usage "duplicate :query"
      query=${token#:query=}; have_query=yes
      [ -n "$query" ] || usage "empty :query" ;;
    *) usage "unknown argument" ;;
  esac
done
[ -n "$repo" ] || usage "missing :repo"

require_login
gh_try default_branch repo view "$repo" --json defaultBranchRef --jq '.defaultBranchRef.name // "none"' ||
  { block "cannot read $repo ($GH_ERR)"; finish; }
out repo "$repo"
out default_branch "$default_branch"

# Classify guideline files in the root, .github, and docs directories (GitHub's lookup order).
classify='.[] | (.name | ascii_downcase) as $n |
  if .type == "dir" then
    if $n == "issue_template" then "issue_dir \(.path)"
    elif $n == "pull_request_template" then "pr_dir \(.path)" else empty end
  elif ($n | test("^contributing(\\.|$)")) then "contributing \(.path)"
  elif ($n | test("^code[-_]of[-_]conduct(\\.|$)")) then "code_of_conduct \(.path)"
  elif ($n | test("^security(\\.|$)")) then "security \(.path)"
  elif ($n | test("^pull_request_template(\\.|$)")) then "pr_template \(.path)"
  elif ($n | test("^(agents|claude)\\.md$|^copilot-instructions\\.md$")) then "agent_instructions \(.path)"
  elif ($n | test("(^|[-_.])ai[-_]?(policy|usage|use|contributions?)|^ai\\.md$")) then "ai_policy_file \(.path)"
  else empty end'
found=''
for dir in '' .github docs; do
  if gh_try listing api "repos/$repo/contents/$dir" --jq "$classify"; then
    found="$found$listing
"
  else
    case $GH_ERR in *404*|*"Not Found"*) ;; *) block "cannot list ${dir:-root} in $repo ($GH_ERR)" ;; esac
  fi
done
paths() { printf '%s' "$found" | sed -n "s/^$1 //p"; }
list() { v=$(paths "$1" | paste -sd, -); out "$1" "${v:-none}"; }
for key in contributing code_of_conduct security agent_instructions ai_policy_file pr_template; do list "$key"; done

# Template names inside the template directories.
for key in issue_dir pr_dir; do
  for dir in $(paths "$key"); do
    gh_try names api "repos/$repo/contents/$dir" --jq '[.[] | select(.type == "file") | .name] | join(",")' ||
      names="unreadable ($GH_ERR)"
    case $key in issue_dir) out issue_templates "$dir: ${names:-none}" ;; *) out pr_templates "$dir: ${names:-none}" ;; esac
  done
done
[ -n "$(paths issue_dir)" ] || out issue_templates none

# AI-policy hits in contributing, policy, and PR-template files.
ai_re='(^|[^[:alnum:]])AI([^[:alnum:]]|$)|[Ll][Ll][Mm]s?([^[:alnum:]]|$)|[Cc]opilot|ChatGPT|Claude|[Aa]rtificial [Ii]ntelligence|[Gg]enerative|[Mm]achine[- ]generated'
hits=0
IFS='
'
for path in $(paths contributing; paths ai_policy_file; paths pr_template); do
  [ "$hits" -lt 5 ] || break
  gh_try body api -H 'Accept: application/vnd.github.raw' "repos/$repo/contents/$path" ||
    { out ai_policy "$path: unreadable ($GH_ERR)"; continue; }
  matches=$(printf '%s\n' "$body" | grep -nE "$ai_re" | sed -n "1,$((5 - hits))p")
  for m in $matches; do
    line=${m%%:*}; text=$(printf '%s' "${m#*:}" | tr -s ' \t' ' ' | cut -c1-200)
    out ai_policy "$path:$line: $text"; hits=$((hits + 1))
  done
done
unset IFS
out ai_policy_hits "$hits$( [ "$hits" -lt 5 ] || printf ' (limit reached)' )"

# Possible duplicates: open and closed issues and PRs matching the query.
if [ "$have_query" = yes ]; then
  out duplicates_query "$query"
  if gh_try dups search issues --repo "$repo" --include-prs --limit 5 \
    --json number,title,state,isPullRequest,url \
    --jq "$JQ_DEFS"'.[] | "duplicate: #\(.number) \(.state) \(if .isPullRequest then "pr" else "issue" end) \(.title | t(100)) | \(.url)"' -- "$query"; then
    [ -n "$dups" ] && printf '%s\n' "$dups" || out duplicates none
  else
    block "duplicate search failed ($GH_ERR)"
  fi
fi
finish
