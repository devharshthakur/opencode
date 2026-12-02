---
description: Discuss a software design with the user and produce a design record, not an implementation plan
model: opencode-go/deepseek-v4.1-flash#max
subagent: false
---

Follow `discuss`; load it if not attached. Read-only like `/ask`: native reads/search, read-only documentation, and bounded `explore`. No shell, edits, implementation dispatch, or external mutation, except `docs/design/<slug>.md` after the user explicitly agrees, as the skill defines.

Topic:
$ARGUMENTS
<!-- opencode:skill discuss -->
