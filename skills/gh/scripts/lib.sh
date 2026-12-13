#!/bin/sh
# Shared helpers for the read-only /gh scripts. Source it; do not run it.
# Callers set SYNTAX before sourcing. Every helper here only reads.

export GIT_OPTIONAL_LOCKS=0 GIT_NO_LAZY_FETCH=1 GIT_TERMINAL_PROMPT=0
export GH_PROMPT_DISABLED=1 GH_NO_UPDATE_NOTIFIER=1 GH_PAGER=cat NO_COLOR=1 LC_ALL=C

git_read() {
  git --no-pager -c core.fsmonitor=false -c core.hooksPath=/dev/null "$@"
}

blockers=0
out() { printf '%s: %s\n' "$1" "$2"; }
block() { printf 'BLOCKER: %s\n' "$1"; blockers=$((blockers + 1)); }
finish() {
  if [ "$blockers" -gt 0 ]; then out result blocked; exit 3; fi
  out result ready
  exit 0
}
usage() {
  printf 'Usage error: %s\n' "$1" >&2
  printf 'Syntax: %s\n' "$SYNTAX" >&2
  exit 2
}

# Validators for argument values.
valid_repo() {
  case $1 in
    */*/*|/*|*/|-*|*/-*|*[!A-Za-z0-9._/-]*|'') return 1 ;;
    */*) return 0 ;;
  esac
  return 1
}
valid_num() {
  case $1 in ''|*[!0-9]*|0*) return 1 ;; esac
  return 0
}

# jq prelude: one-line, truncated text. t(n) cuts to n characters and marks the cut.
JQ_DEFS='def one: (. // "") | tostring | gsub("[\r\n\t]+"; " ");
def t(n): one | if length > n then .[:n] + " [truncated " + (length | tostring) + " chars]" else . end;'

# gh_try VAR cmd...: run gh, store stdout in VAR; on failure store the first
# stderr line in GH_ERR and return 1.
gh_try() {
  _var=$1; shift
  _err=$(mktemp "${TMPDIR:-/tmp}/gh-helper.XXXXXX") || return 1
  if _res=$(gh "$@" 2>"$_err"); then
    rm -f "$_err"; eval "$_var=\$_res"; return 0
  fi
  GH_ERR=$(sed -n '1p' "$_err" | cut -c1-200); rm -f "$_err"
  eval "$_var=\$_res"; return 1
}

# Login of the authenticated gh user; blocks and finishes when unauthenticated.
me=''
require_login() {
  gh_try me api user --jq .login || { block "gh is not authenticated ($GH_ERR); run gh auth login"; finish; }
}

# digest STRING: stable content hash for gate re-verification.
digest() { printf '%s' "$1" | git hash-object --stdin; }
