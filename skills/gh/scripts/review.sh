#!/bin/sh
# Summarize a pull request's review state for /gh: files, reviews, checks, open threads.
# Usage: sh review.sh :repo=<owner>/<name> :pr=<N>
# Output: "key: value" lines (max 50 file lines, max 30 thread lines with a 200-char
# excerpt), "digest: <hash>", "BLOCKER: ..." lines, "result: ready|blocked".
# Exit: 0 ready, 3 blocked, 2 usage error. Read-only gh queries only.
set -u
set -f
SYNTAX='review.sh :repo=<owner>/<name> :pr=<N>'
. "$(dirname "$0")/lib.sh"

repo=''; pr=''
for token in "$@"; do
  case $token in
    :repo=*)
      [ -z "$repo" ] || usage "duplicate :repo"
      repo=${token#:repo=}; valid_repo "$repo" || usage "invalid :repo (expected owner/name)" ;;
    :pr=*)
      [ -z "$pr" ] || usage "duplicate :pr"
      pr=${token#:pr=}; valid_num "$pr" || usage "invalid :pr number" ;;
    *) usage "unknown argument" ;;
  esac
done
[ -n "$repo" ] || usage "missing :repo"
[ -n "$pr" ] || usage "missing :pr"

require_login

view_filter="$JQ_DEFS"'
"url: \(.url)",
"title: \(.title | t(120))",
"state: \(.state | ascii_downcase)",
"head_sha: \(.headRefOid)",
"review_decision: \(if (.reviewDecision // "") == "" then "none" else .reviewDecision end)",
"files_changed: \(.changedFiles) (+\(.additions) -\(.deletions))",
(.files[:50][] | "file: \(.path) +\(.additions) -\(.deletions)"),
(if (.files | length) > 50 then "files_omitted: \((.files | length) - 50)" else empty end),
(if (.latestReviews | length) == 0 then "review: none" else
  (.latestReviews[] | "review: \(.author.login) \(.state) \(.submittedAt)\(if (.body // "") == "" then "" else ": \(.body | t(200))" end)")
end),
"digest_input: \([.headRefOid, .reviewDecision, [.latestReviews[] | [.author.login, .state, .submittedAt]]] | tojson)"'
gh_try view pr view "$pr" --repo "$repo" \
  --json url,title,state,headRefOid,reviewDecision,changedFiles,additions,deletions,files,latestReviews \
  --jq "$view_filter" || { block "pr $pr not readable in $repo ($GH_ERR)"; finish; }
printf '%s\n' "$view" | sed '/^digest_input: /d'
dinput=$(printf '%s\n' "$view" | sed -n 's/^digest_input: //p')

# All checks, not only required ones; gh exits non-zero for pending or failing checks.
if gh_try checks pr checks "$pr" --repo "$repo" --json bucket \
  --jq 'group_by(.bucket) | map("\(.[0].bucket)=\(length)") | join(" ")' || [ -n "$checks" ]; then
  out checks "${checks:-none reported}"
else
  case $GH_ERR in
    *"no checks reported"*) out checks "none reported" ;;
    *) out checks "unknown ($GH_ERR)" ;;
  esac
fi

# Unresolved review threads (first 100 threads; first comment plus reply count).
owner=${repo%%/*}; name=${repo#*/}
query='query($owner: String!, $name: String!, $n: Int!) {
  repository(owner: $owner, name: $name) { pullRequest(number: $n) { reviewThreads(first: 100) {
    totalCount pageInfo { hasNextPage }
    nodes { id isResolved isOutdated path line originalLine
      comments(first: 1) { totalCount nodes { author { login } body } } } } } } }'
thread_filter="$JQ_DEFS"'
.data.repository.pullRequest.reviewThreads as $rt |
[$rt.nodes[] | select(.isResolved | not)] as $open |
"threads_unresolved: \($open | length) of \($rt.totalCount)\(if $rt.pageInfo.hasNextPage then " (only the first 100 threads read)" else "" end)",
($open[:30][] | .comments as $c |
  "thread: \(.path):\(.line // .originalLine // "?")\(if .isOutdated then " [outdated]" else "" end) by \($c.nodes[0].author.login // "ghost") (+\($c.totalCount - 1) replies): \($c.nodes[0].body | t(200))"),
(if ($open | length) > 30 then "threads_omitted: \(($open | length) - 30)" else empty end),
"digest_input: \([$open[] | [.id, .comments.totalCount]] | tojson)"'
if gh_try threads api graphql -f query="$query" -F owner="$owner" -F name="$name" -F n="$pr" --jq "$thread_filter"; then
  printf '%s\n' "$threads" | sed '/^digest_input: /d'
  dinput="$dinput$(printf '%s\n' "$threads" | sed -n 's/^digest_input: //p')"
else
  block "review threads not readable ($GH_ERR)"
fi
out digest "$(digest "$dinput")"
finish
