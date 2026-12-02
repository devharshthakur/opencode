# Fix a bug

oc has two bug commands. Use `/fix` when you don't yet know the cause, and
`/fix:quick` when the bug is small and you already know where it is.

## `/fix`: investigate, then repair

```text
/fix Users are logged out after refreshing the settings page
```

### What happens

1. **Read first.** oc reads the relevant code, tests, and setup without changing
   anything.
2. **Reproduce in a throwaway copy.** If it needs to run experiments, add logging,
   or write a temporary test, it copies your current code, including uncommitted
   changes, to a temporary folder outside your project. Your checkout is never
   touched during diagnosis.
3. **Prove the cause.** It forms hypotheses and tests each one until the evidence
   points to a single root cause.
4. **Propose a repair plan.** You get a normal plan with a gate, such as
   `Gate: plan r1`. It explains the cause, the evidence, and the fix.
5. **Repair after approval.** Reply `approve r1`. oc fixes the root cause in your
   checkout, confirms the bug is gone, and removes the temporary copy.

### What it won't do

- Patch the symptom and leave the real cause behind.
- Use your real databases, credentials, or live services without asking.
- Commit, stash, reset, or switch branches.

If the root cause needs a large refactor, the plan says so, and you decide.

## `/fix:quick`: small, known bugs

```text
/fix:quick The date in the footer shows the wrong year
```

oc checks that the bug is real, makes the smallest root-cause repair, runs focused
checks, and reports. There's no plan or approval step, because running the command
is the approval.

If the bug turns out to be bigger or unclear, oc stops and suggests `/fix` instead
of guessing.

## Choosing between them

| Situation | Command |
| :--- | :--- |
| You don't know why it happens | `/fix` |
| It only fails sometimes, or only in one environment | `/fix` |
| You can point to the line, and the change is small | `/fix:quick` |
| Several files or modules are involved | `/fix` |

## Next steps

Commit the repair with [`/commit`](./commit-and-pr).
