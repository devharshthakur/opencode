---
description: Create a project-local OpenCode skill from supplied context and a confirmed design
subagent: false
---

Follow the `create-skill` skill. Execute directly with the current session model; no worker. Invocation starts a read-only skill-design task under the `plan` workflow lock and authorizes local creation or update only after approval through its plan gate; it does not authorize commits, publishing, installs, or changes outside the approved skill. Default target: the active project's `.opencode/skills/<id>/SKILL.md`; use the global skills directory only when explicitly requested. Read any attached or pasted context before asking questions. Preserve existing work and ask before replacing or merging an existing skill. Follow the skill's discovery, design, creation, and validation procedure.

Request and supplied context:
$ARGUMENTS
<!-- opencode:skill create-skill gate -->
<!-- opencode:lock plan -->
