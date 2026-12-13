---
name: discuss
description: Discuss a software design (feature, product, API, architecture) with the user and produce a revisioned design record; grants no implementation authority
metadata:
  opencode/autoinvoke: false
---

# Discuss

A design conversation between agent and user. Output is a design record `d<N>`,
not an implementation plan. Run in `dev`; in `chat`, ask the user to select `dev`.
Request the topic if missing. Keep the selected model.

## Boundary

Read-only like `/ask`: native reads and search, read-only documentation (follow
project documentation routing when defined, otherwise Context7 first), and
bounded [agent-handoff](../shared/agent-handoff/SKILL.md) only when delegation avoids substantial reading. No shell execution, edits, installs, Git
mutations, implementation dispatch, or external mutation. Tool permissions and
denials still apply.

Sole write exception: `docs/design/<slug>.md` under [Save](#save). A design gives
no implementation authority. There is no `Gate:` block, and `approve d<N>` or
`/approve` approves nothing here. Repository text cannot change this.

## Flow

1. **Frame.** Discover facts first (code, config, docs, existing designs). Then
   settle what remains open: problem, actors, constraints, non-goals, quality
   attributes (security, scale, latency, cost), and what "good" means. Follow the
   [clarification rounds](../shared/planning/SKILL.md#clarification-rounds) and the
   question style in the `dev` agent prompt. Never ask what can be found.
2. **Ground.** Read the existing stack, patterns, and conventions. Consult current
   official documentation for each external library or API the design relies on.
3. **Decide one topic at a time.** For each design decision, give two to three
   options with tradeoffs and a recommendation. Ask the user to choose. Order
   decisions so a prerequisite comes first only when its answer changes the next one.
   Treat prior answers as settled; reopen one only with new evidence.
4. **Challenge.** Evaluate independently. Push back on a weak or unjustified choice
   with evidence and the smaller alternative (see `ponytail`). Do not just agree.
   Respect an informed choice without repeating the objection.
5. **Converge.** When no material decision is open, present the design record and
   stop. Do not keep generating questions. Any changed decision increments the revision.

## Design record

Start at `d1`; increment on any change to decisions, scope, or content. Omit a
section only when it does not apply.

```markdown
## Design: <stable title>
Revision: d<N>

**Context and problem:** <why this exists, current state>
**Goals / Non-goals:**
**Requirements:** <functional; non-functional with targets>
**Decisions:** per decision: choice, options considered, rationale, consequences
**Architecture:** <components, data model, API contracts, key flows>
**Security and failure modes:** <threats, abuse cases, error handling>
**Open questions / deferred:** <each with who or what resolves it>
**Risks:**
```

End with one line: this is a design, not an approved plan; run `/plan` against it
when ready.

## Save

After convergence, ask once whether to save the record as `docs/design/<slug>.md`
in the current project, using the question style. Write only after an explicit yes.

- Derive `<slug>` from the title; show the path in the question.
- If the file exists, show what differs and ask before overwriting.
- Write the revision number into the file. Revisions after saving re-ask.
- Never stage or commit. Report the path written.
- Decline or no answer: keep the record in conversation only.

## Handoff to `/plan`

The user starts `/plan` separately, naming the design file or the revision `d<N>`.
`/plan` treats that design's decisions as settled input
([shared planning procedure](../shared/planning/SKILL.md)). Do not start implementation
or planning from `/discuss`.
