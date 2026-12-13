# Your first task

This walkthrough takes one small change from idea to commit, so you see every step
of the oc workflow once. Use a real project with a clean Git working tree.

## 1. Ask about the code (optional)

If you're new to the project, start with a question. `/ask` only reads, so it's
always safe:

```text
/ask Where is the README generated, and is there a docs folder?
```

## 2. Ask for a plan

```text
/plan Add a "Getting help" section to the README
```

oc looks around the project, then asks about anything that would change the result.
Answer in the question prompt, or type your own answer.

Then it shows a plan like this:

```md
## Plan: Add a Getting help section
Revision: r1

**Steps:**
- [ ] T1 README has a "Getting help" section with issue and discussion links
- [ ] T2 Links resolve

Gate: plan r1
Ready to implement revision 1 locally, without isolation, commits, or publishing.
Reply `approve r1` (or `/approve`) to proceed, or describe changes.
```

Nothing has changed in your project yet.

## 3. Revise or approve

Not quite right? Describe the change you want, such as "also mention the Discord".
oc replies with revision `r2`, and only `r2` can be approved now.

When the plan looks right, reply:

```text
approve r1
```

You can also run `/approve` when exactly one plan is waiting.

## 4. Let it build

oc confirms `Approved: plan r1`, makes the change, runs the checks it planned, and
reviews its own diff. Then it reports:

- what changed and how it was checked;
- anything it skipped, and why;
- that the work is local and uncommitted.

Look at the diff yourself with `git diff`.

## 5. Commit

```text
/commit
```

oc proposes one or more commits as a table with type, subject, and files, and ends
with `Gate: commit c1`. Reply `approve c1` to create them. Nothing is pushed.

## What you learned

- Questions and plans never change files.
- `approve r<N>` approves exactly one plan revision.
- Building, committing, and pushing are separate steps.

## Next steps

- Browse the [guides](/guides/) for bug fixes, audits, and pull requests.
- Read [Approval gates](/concepts/approval-gates) to see exactly what an approval
  allows.
