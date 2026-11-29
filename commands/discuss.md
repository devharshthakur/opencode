---
description: Discuss a software design with the user and produce a design record, not an implementation plan
subagent: false
---

Follow `discuss`; load it if not attached. Run in `dev`; in `chat`, ask the user to select `dev` and do not switch for them. Read-only like `/ask`: native reads/search, read-only documentation, and bounded `explore`. No shell execution, edits, implementation dispatch, or external mutation. One exception: write `docs/design/<slug>.md` only after the user explicitly agrees to that file, as the skill defines.

Topic:
$ARGUMENTS
<!-- opencode:skill discuss ponytail -->
