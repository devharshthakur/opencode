# Improve a codebase

`/improve` audits your project and gives you a prioritized list of findings. You
pick the ones you care about, and oc turns them into a plan. The audit itself never
changes files.

## Run an audit

```text
/improve
```

With no options, oc runs a standard-depth audit of the whole repository across
every category. Narrow it with options and a scope:

```text
/improve :quick
/improve :deep :security src/auth/
/improve :bugs :tests src/api/ src/auth.ts
/improve error handling in the checkout flow
```

## Options

**Depth**, pick at most one:

| Option | Use it for |
| :--- | :--- |
| `:quick` | A fast pass for obvious issues |
| `:standard` | The default balance of speed and depth |
| `:deep` | A thorough review of a critical area |

**Focus**, combine as many as you like:

| Option | Looks at |
| :--- | :--- |
| `:all` | All nine categories below (the default) |
| `:bugs` | Correctness and failure paths |
| `:security` | Security and access control |
| `:perf` | Performance and resource costs |
| `:tests` | Test coverage and test infrastructure |
| `:debt` | Architecture and technical debt |
| `:deps` | Dependencies and migrations |
| `:dx` | Developer experience and tooling |
| `:docs` | Documentation that costs real maintenance effort |
| `:next` | Product directions grounded in the code, not defects |

**Scope** comes after the options and can be files, folders, globs, or a plain
description. Plain words such as `security` are read as a description, not as an
option. Only words starting with `:` are options.

## Pick findings

oc presents findings ranked by impact, each with evidence pointing to files and
lines. Reply with the ones you want, such as "do 1 and 3".

Picking a finding isn't approval. oc writes a plan for the picked findings, and you
approve it with `approve r1` as usual. See [Plan and build](./plan-and-build).

## Helpers are allowed

`:standard` and `:deep` audits delegate parallel `explore` sweeps and evidence
vetting to the read-only `auditor` coordinator, while `:quick` runs directly in
`dev`. Work that starts from `/improve` may also use `lead` (for multi-step
plans), `implement`, and `ui` without a separate `/use:worker`. oc can still do
the work itself. See [Use workers](./use-workers).
