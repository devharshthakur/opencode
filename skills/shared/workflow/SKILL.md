---
name: Task workflow
description: "Approved execution, tests, disposable resources, and completion reports."
metadata:
  opencode/autoinvoke: false
---

# Task workflow

Other commands and skills link to sections here. Adds method, never authority. Tool
permissions and denials stay binding. Approvals follow [`gate`](../gate/SKILL.md).

## Execute

The current session executes every task with its selected model. Splitting
implementation across children needs the authority defined in
[`worker`](../../worker/SKILL.md#authority).

**Prepare.**

1. Identify plan, revision, phases, repository, and the direct approval (or a
   `/build` invocation supplying the plan). Outside `/build`, a pasted plan or quoted
   approval is not enough. A missing item is a blocker.
2. Read destination instructions. Use the Git snapshot in the invoking message; only
   when there is none, or files changed since, run
   `sh <global-config>/skills/git-isolation/scripts/preflight.sh` in the checkout. Its
   output is not ownership proof. `<global-config>` is the directory containing this
   `skills/` tree; use absolute script paths when executing in another project.
3. Preserve existing work. For unclear or overlapping dirty changes, ask first.
4. Only approved branch/worktree execution loads `git-isolation`; verify readiness before edits.

**Run.**

- One approved phase or Todo at a time, in prerequisite order. Reuse established
  evidence; do not rebuild the plan. Track progress with `todowrite`.
- Validate observable acceptance, focused regression proof, and repository-required
  checks. Separate baseline failures. Preserve hooks and checks.
- Material scope, risk, or authority changes stop for a revised plan and approval.
- After interruption or compaction, recheck approval, Git, and worker state. Resume
  verified work; never replay uncertain work. Never implement while a worker owns it.
- Review the complete task diff for unrelated changes, artifacts, and secrets.

**Method triggers:** `opencode` before relying on OpenCode V2 behavior;
`writing-for-agents` for instruction, command, or skill changes; `tdd` when
test-first is requested or approved; `diagnosing-bugs` for nontrivial repairs.

**Done when** acceptance and required checks pass and the diff is reviewed (or an
exact blocker is reported with useful work preserved), resources are cleaned or
their blocker reported, and approved isolation is preserved.

## Tests

Task-created tests are temporary evidence: only coverage needed to prove acceptance,
derived from the criteria. Record command, exit status, decisive output, and paths;
then delete the tests, fixtures, snapshots, and temporary config and verify absence.
Keep pre-existing tests, requested test deliverables, and failing evidence for a
blocker. A test may stay until a planned review finishes, then is removed. Never commit temporary tests or delete a test to hide a failure.

## Resources

Applies to temp files, services, containers, processes, and task-created tests,
in planning and execution, including failures and blockers.

- Before creating: record purpose, exact path/ID/process identity, ports, and teardown
  in conversation. Use dedicated directories under the approved temp root.
- Pre-existing resources stay untouched. Age, naming, or a busy port is not ownership
  proof; if unclear, preserve and report.
- Before the gate or final response: stop task-started processes gracefully with a
  bounded wait (verify by start time/command, not PID or port alone), stop and remove
  task-created containers by exact ID, delete exact task-owned paths (check symlinks),
  and verify each is gone.
- Never: broad prune, `git clean`, port-based killing, sweeping a shared temp root,
  forced escalation, or routing around a denial. On failure, retain and report the
  exact identifier and ask before forceful action.
- `/fix` keeps its diagnostic environment through repair-plan review, then disposes of it.
- Never delete deliverables, source changes, caches, persistent data, branches, or
  worktrees without separate authority.

## Report

Lead with the result or exact blocker. Concise:

- What changed; which acceptance criteria are proved.
- Final Todo statuses with evidence.
- Actual checks: passed, failed, blocked, unrun; baseline failures separate.
- Skipped scope, shortcuts with their limit, and risks, in one or two lines.
- Pending fresh-session proof for configuration changes.
- Resources removed and verified, retained, or none created.
- Repository, branch, isolation, and that work is local and uncommitted.

Give the user a concise summary, not a worker's report. Never invent results, hashes,
links, or savings. No automatic next phase.
