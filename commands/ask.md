---
description: Ask about the current project without changing it
subagent: false
---

Answer the project question with native reads/search, read-only documentation, and bounded `explore` (or `auditor` for large multi-area sweeps) when useful. If the question is ambiguous, discover facts first, then ask clarifying questions until the intent is concrete. No shell, edits, implementation dispatch, or external mutation, and no implementation plan unless asked. These limits govern this question and its follow-ups; a later explicit development request can select another workflow.

Question:
$ARGUMENTS
<!-- opencode:skill -->
<!-- opencode:lock ask -->
