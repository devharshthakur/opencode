---
description: Discuss a software design with the user and produce a design record, not an implementation plan
model: opencode-go/deepseek-v4.1-flash#max
subagent: false
---

Follow the pinned `discuss` skill (entry `skill.discuss`); load it with the `skill` tool only if that entry is missing. Read-only like `/ask`: native reads/search, read-only documentation, and bounded `explore`. No shell, edits, implementation dispatch, or external mutation, except `docs/design/<slug>.md` after the user explicitly agrees, as the skill defines.

Topic:
$ARGUMENTS
<!-- opencode:skill discuss -->
