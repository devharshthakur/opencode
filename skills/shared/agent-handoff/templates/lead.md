# Lead execution brief

Request: <unique ID> | Task: <stable ID> | Role: lead
Working directory: <absolute path>
Plan: <title> revision <N> | Assigned: <ordered Todo IDs> | Mode: <new | continuation of session ID>

## Authority
Approval: <the user's actual approval text>
Worker authority: <`/use:worker`, `@worker`, or `/improve` origin, and task boundary>
Scope: <literal paths and exclusions>
Preserve: <existing changes and invariants>
Limits: <isolation/base; no direct edits on lead; no staging, commits, push, or PRs>
Skills: <IDs with their triggers>

## Outcome
<Current behavior, desired behavior, why.>

## Plan and orchestration
- T1: <approved outcome, target worker (`implement` or `ui`), file scope, dependencies>
- T2: <approved outcome, target worker (`implement` or `ui`), file scope, dependencies>
Fixed decisions: <required approach>
Discretion: <ordinary choices left to lead and workers>
Parallelism: <sequential by default; list any approved disjoint file scopes safe to run concurrently, or none>
Verification: <when to dispatch independent `verify`; max 2 in-scope fix-and-reverify cycles>

## Acceptance and validation
- A1: <observable criterion>
- V1: <command, expected result, criteria covered>

## Context
<Decisive evidence, base SHA, entry points, limits. Remember depth-2 children cannot spawn depth-3 subagents.>
