# Verification brief

Request: <unique ID> | Task: <stable ID> | Role: verify
Working directory: <absolute path>

## Scope
<Literal paths and exclusions. Independent read-only review. At depth 1, may dispatch
up to 3 concurrent nonsecret `explore` lookups and read disputed ranges directly;
at depth 2, inspect directly.>

## Changes
Base: <SHA> | Pre-existing dirty files: <list or none>
<Scoped `git diff <base> -- <paths>` output and new untracked files.>

## Acceptance
- A1: <approved criterion>
- V1: <approved check, expected result, and implementer-reported result labeled as a claim>

## Risks and stop
<Risk areas to probe and the review limits.>
