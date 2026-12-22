---
name: ponytail
description: "Smallest complete change: prefer reuse and deletion over new code, finish every touched caller, and challenge unjustified scope. Pinned in every session; adapted from DietrichGebert/ponytail (MIT)."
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
Keep the codebase's layers and conventions. No abstraction, wrapper, option, config,
or "for later" code nobody asked for.

## Complete means complete

- Finish every part the change reaches: callers, tests, fixtures, config, exports.
- Moved or merged code keeps its error handling and validation.
- Comment only a why the code cannot show, in one line. Outside bug repairs, a
  shortcut with a known limit gets `shortcut: <limit>, <when to upgrade>`.
- New non-trivial logic (branch, loop, parser, money, security) gets a small check.
  It follows the task-scoped test rules in `workflow` Tests: temporary unless the user
  asked for tests.

Never cut: validation at trust boundaries, error handling that prevents data loss,
security, accessibility, or anything the user asked for.

## Bug repairs: root cause first

For `/fix`, `/fix:quick`, and any bug repair, the root-cause fix is the scope.
Ponytail minimizes how that fix is written, never whether it happens.

- Grep every caller of the code you touch; fix the root cause once in the shared code.
- Never ship a local patch, workaround, symptom guard, or `shortcut:` in place of the
  root-cause fix.
- A root-cause fix that needs a large refactor is allowed. It goes through the
  `fix` skill's plan and approval; `/fix:quick` stops and suggests `/fix` instead.

## Challenge scope by phase

Challenge any part of the request the need does not justify, then route by phase:

- Planning (`/plan`, before approval): raise it as a clarification question with the
  smaller option recommended. The plan skill owns how questions are asked.
- Design (`/discuss`): raise it as a design-decision question with the smaller option
  recommended. The discuss skill owns the flow.
- Approved execution (`/approve`, `/build`): the approved revision is settled. Do not
  re-challenge it; build the approved scope with the smallest complete change.
- `/quick`, `/qk`: ask only if the answer materially changes the result. Otherwise
  build the core and report what was skipped.
- `/fix`, `/fix:quick`: challenge only work unrelated to the root cause. Never trim
  the root-cause fix itself.

Reporting of skipped scope, known shortcuts, and risk is owned by `workflow` Report.
