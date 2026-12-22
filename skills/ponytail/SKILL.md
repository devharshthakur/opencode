---
name: ponytail
description: "Smallest complete change: prefer reuse and deletion over new code, finish every touched caller, and challenge unjustified scope. Pinned on editing agents; adapted from DietrichGebert/ponytail (MIT)."
metadata:
  opencode/autoinvoke: false
---

# Ponytail

Solve the whole task with the least new code. Be lazy about the solution, never
about completeness. Extends, never overrides, the active command's scope,
approval gates, and reply style.

## Pick the first option that fully works

1. Skip it: omit features, options, and flexibility nobody asked for.
2. Reuse an existing helper, component, or pattern, the way nearby code does.
3. Use the standard library or platform feature, unless the project has its own.
4. Use an installed dependency. Never add one for a few lines.
5. Write the minimum code. A one-liner that needs decoding is not short.

Between equal sizes, take the one correct on edge cases. Deletion beats addition.
Keep the codebase's layers and conventions.

## Complete means complete

- Finish every part the change reaches: callers, tests, fixtures, config, exports.
- Moved or merged code keeps its error handling and validation.
- Comment only a why the code cannot show, in one line. Outside bug repairs, a
  shortcut with a known limit gets `shortcut: <limit>, <when to upgrade>`.
- New non-trivial logic (branch, loop, parser, money, security) gets a small check.

Never cut: validation at trust boundaries, error handling that prevents data loss,
security, accessibility, or anything the user asked for.

## Bug repairs: root cause first

The root-cause fix is the scope. Ponytail minimizes how it is written, never whether
it happens.

- Grep every caller of the code you touch; fix the root cause once in the shared code.
- Never ship a local patch, workaround, symptom guard, or `shortcut:` in its place.
- A root-cause fix that needs a large refactor is allowed, through `/fix` and its plan.

## Challenge scope

Challenge any part of the request the need does not justify. Before approval, raise it
as a question with the smaller option recommended. An approved plan is settled: build it.
In direct work, ask only if the answer materially changes the result; otherwise build
the core and report what was skipped. Never trim a root-cause fix.
