# Implementation brief

Request: <unique ID> | Task: <stable ID> | Role: <implement | ui>
Working directory: <absolute path>
Plan: <title> revision <N> | Assigned: <Todo IDs> | Mode: <new | continuation of session ID>

## Authority
Approval: <the user's actual approval text>
Worker authority: <`/use:worker`, `@worker`, or `/improve` origin, and task boundary>
Scope: <literal paths and exclusions>
Preserve: <existing changes and invariants>
Limits: <isolation/base; no staging, commits, push, or PRs>
Skills: <IDs with their triggers>

## Outcome
<Current behavior, desired behavior, why.>

## Plan
- T1: <approved outcome and steps>
Fixed decisions: <required approach>
Discretion: <ordinary choices left to the worker>

## Acceptance and validation
- A1: <observable criterion>
- V1: <command, expected result, criteria covered>

## Context
<Decisive evidence, entry points, limits. At depth 1, bounded nonsecret `explore`
lookups (up to 2 concurrent) are allowed; at depth 2 (under `lead`), inspect directly.>
