// Pin skills as session instruction entries so compaction never drops them,
// enforce command workflow locks with session permissions and permission hooks,
// and guard unpermissioned Code Mode tools with explicit permission checks.
//
// `caveman` is pinned on every session by default; a message starting with
// "stop caveman" or "normal mode" unpins it, and one starting with "caveman mode"
// or "/caveman" pins it again. `ponytail` is pinned on editing agents (`dev`,
// `implement`, `ui`), `workflow` is auto-pinned on worker agents (`implement`,
// `ui`, `lead`), and `agent-handoff` is auto-pinned on coordinator agents (`lead`,
// `auditor`). A command's trailing `<!-- opencode:skill [<id>...] -->` marker replaces
// the previous command's skills; an empty marker clears them. A trailing
// `<!-- opencode:lock ask|discuss|plan|fix|keep|approve -->` marker enforces
// or updates that workflow's write/execution boundary. Missing pins are
// restored after every compaction.
//
// Session instruction entries are the only state: several plugin instances can
// serve one session, so nothing is cached in memory.

import { readdir, realpath } from "node:fs/promises"
import { dirname, isAbsolute, join, relative, resolve } from "node:path"
import { Plugin } from "@opencode/plugin"

const CAVEMAN = "caveman"
const PONYTAIL = "ponytail"
const WORKFLOW = "workflow"
const AGENT_HANDOFF = "agent-handoff"
const PONYTAIL_AGENTS = new Set(["dev", "implement", "ui"])
const WORKFLOW_AGENTS = new Set(["implement", "ui", "lead"])
const HANDOFF_AGENTS = new Set(["lead", "auditor"])
const MANAGED_ALWAYS = new Set([CAVEMAN, PONYTAIL])
const MODE_KEY = "caveman-mode"
const LOCK_KEY = "workflow-lock"

const skillMarker = /\n?<!--\s*opencode:skill((?:\s+[a-z0-9-]+)*)\s*-->\s*$/
const lockMarker = /\n?<!--\s*opencode:lock\s+(ask|discuss|plan|fix|keep|approve)\s*-->\s*$/
const approvalInputPattern = /\nApproval input:(?:\n([\s\S]*))?$/
const cavemanOff = /^(stop caveman|normal mode)\b/i
const cavemanOn = /^(caveman mode\b|\/caveman(?!\s+status\b)(\s|$))/i
const plainPlanApprove = /^approve\s+r\d+\b/i
const briefFlag = /(?:^|\s):brief(?:\s|$)/i
const nonPlanGateID = /^(?!r\d+\b)[a-z]\d+\b/i
const discussDesignFile = /^docs\/design\/[^/]+\.md$/

const compactionNote =
  "Pinned skills (instruction entries keyed `skill.<id>`) survive compaction; do not restate them. " +
  "Under Important Context, list any skill loaded through the `skill` tool that the remaining work still needs, " +
  "so it can be loaded again."

type LockMode = "ask" | "discuss" | "plan" | "fix"
type LockDirective = LockMode | "keep" | "approve"
type DenyRule = { readonly action: string; readonly resource: string; readonly effect: "deny" }

// Pure deny rules only: child subagents inherit session permissions at creation,
// so never place `allow` rules here.
const LOCK_PERMISSIONS: Record<LockMode, readonly DenyRule[]> = {
  ask: [
    { action: "edit", resource: "*", effect: "deny" },
    { action: "shell", resource: "*", effect: "deny" },
    { action: "subagent", resource: "implement", effect: "deny" },
    { action: "subagent", resource: "ui", effect: "deny" },
    { action: "subagent", resource: "lead", effect: "deny" },
  ],
  discuss: [
    { action: "shell", resource: "*", effect: "deny" },
    { action: "subagent", resource: "implement", effect: "deny" },
    { action: "subagent", resource: "ui", effect: "deny" },
    { action: "subagent", resource: "lead", effect: "deny" },
  ],
  plan: [
    { action: "edit", resource: "*", effect: "deny" },
    { action: "subagent", resource: "implement", effect: "deny" },
    { action: "subagent", resource: "ui", effect: "deny" },
    { action: "subagent", resource: "lead", effect: "deny" },
  ],
  fix: [
    { action: "subagent", resource: "implement", effect: "deny" },
    { action: "subagent", resource: "ui", effect: "deny" },
    { action: "subagent", resource: "lead", effect: "deny" },
  ],
}

const LOCK_NOTES: Record<LockMode, string> = {
  ask: "Workflow lock: ask (read-only: edits, shell, and implementation workers are denied until another command changes workflow).",
  discuss:
    "Workflow lock: discuss (shell and implementation workers are denied; edits are limited to docs/design/<slug>.md until another command changes workflow).",
  plan: "Workflow lock: plan (edits and implementation workers are denied until plan approval via `approve r<N>` or `/approve`, or another command).",
  fix: "Workflow lock: fix (implementation workers and edits inside the original checkout are denied until plan approval via `approve r<N>` or `/approve`, or another command).",
}

// Built-in Code Mode tools that skip normal read/edit permission checks.
const CODEMODE_GUARD: Record<string, "edit" | "read"> = {
  opencode_worktree_create: "edit",
  opencode_worktree_remove: "edit",
  opencode_worktree_list: "read",
  opencode_session_create: "edit",
  opencode_session_prompt: "edit",
  opencode_session_move: "edit",
  opencode_session_interrupt: "edit",
  opencode_session_rename: "edit",
  automation_create: "edit",
  automation_update: "edit",
  automation_delete: "edit",
  automation_pause: "edit",
  automation_resume: "edit",
  automation_list: "read",
}

// Guarded Code Mode tools also checked against their normalized tool action so
// allowlisted agents cannot invoke them through `read`/`edit`.
const CODEMODE_TOOL_ACTION = new Set([
  "opencode_session_create",
  "opencode_session_prompt",
  "opencode_session_interrupt",
  "automation_create",
  "automation_update",
  "automation_delete",
  "automation_pause",
  "automation_resume",
  "automation_list",
])

const entryKey = (skillID: string) => `skill.${skillID}`
const modeValue = (on: boolean) => `Caveman mode: ${on ? "on" : "off"}`

function alwaysSkills(agent: string | undefined, cavemanOn: boolean): string[] {
  const role = agent ?? "dev"
  const ids: string[] = []
  if (cavemanOn) ids.push(CAVEMAN)
  if (PONYTAIL_AGENTS.has(role)) ids.push(PONYTAIL)
  if (WORKFLOW_AGENTS.has(role)) ids.push(WORKFLOW)
  if (HANDOFF_AGENTS.has(role)) ids.push(AGENT_HANDOFF)
  return ids
}

function parseLock(value: unknown): LockMode | null {
  if (typeof value !== "string") return null
  const match = value.match(/^Workflow lock: (ask|discuss|plan|fix)\b/)
  return (match?.[1] as LockMode | undefined) ?? null
}

function isInside(base: string, target: string): boolean {
  const rel = relative(base, target)
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel))
}

async function canonicalPath(target: string): Promise<string> {
  const abs = resolve(target)
  const tail: string[] = []
  let current = abs
  while (true) {
    try {
      const real = await realpath(current)
      return tail.length > 0 ? join(real, ...tail.reverse()) : real
    } catch {
      const parent = dirname(current)
      if (parent === current) return abs
      tail.push(relative(parent, current))
      current = parent
    }
  }
}

async function isDiscussDesignTarget(root: string, realRoot: string, resource: string): Promise<boolean> {
  const normalized = resource.replaceAll("\\", "/")
  const abs = isAbsolute(normalized) ? resolve(normalized) : resolve(root, normalized)
  const rel = relative(root, abs).replaceAll("\\", "/")
  if (!discussDesignFile.test(rel)) return false
  const canon = await canonicalPath(abs)
  const canonRel = relative(realRoot, canon).replaceAll("\\", "/")
  return discussDesignFile.test(canonRel)
}

function resolveNextLock(
  currentLock: LockMode | null,
  directive: LockDirective | null,
  hasSkillMarker: boolean,
  promptText: string,
): LockMode | null {
  if (directive === "ask" || directive === "discuss" || directive === "plan" || directive === "fix") {
    return directive
  }
  if (directive === "keep") return currentLock
  if (directive === "approve") {
    if (currentLock !== "plan" && currentLock !== "fix") return currentLock
    const input = (approvalInputPattern.exec(promptText)?.[1] ?? "").trim()
    if (briefFlag.test(input)) return currentLock
    const tokens = input.split(/\s+/).filter((word) => word && !word.startsWith(":"))
    if (tokens.some((token) => nonPlanGateID.test(token))) return currentLock
    return null
  }
  if (hasSkillMarker) return null
  if ((currentLock === "plan" || currentLock === "fix") && plainPlanApprove.test(promptText) && !briefFlag.test(promptText)) {
    return null
  }
  return currentLock
}

// Mirrors the `skill` tool's output so the agent can resolve relative paths
// without reloading a skill that is already pinned.
async function entryValue(id: string, content: string, path: string) {
  const body = content.replace(/^---\n[\s\S]*?\n---\n/, "").trim()
  const lines = [
    `# Skill: ${id}`,
    "",
    `Already loaded: this pinned entry is the \`${id}\` skill. Do not call the \`skill\` tool for \`${id}\`.`,
    "",
    body,
  ]
  if (!isAbsolute(path)) return lines.join("\n")
  const base = dirname(path)
  lines.push(
    "",
    `Base directory for this skill: ${base}`,
    "Relative paths in this skill (e.g., scripts/, reference/) are relative to this base directory.",
  )
  try {
    const entries = await readdir(base, { recursive: true, withFileTypes: true })
    const files = entries
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .filter((file) => file !== path)
      .sort()
    if (files.length > 0) {
      lines.push("", "<skill_files>", ...files.map((file) => `<file>${file}</file>`), "</skill_files>")
    }
  } catch (error) {
    console.error("skill-attach: failed to list skill files", id, error)
  }
  return lines.join("\n")
}

export default Plugin.define({
  id: "skill-attach",
  async setup(ctx) {
    const controller = new AbortController()

    async function entries(sessionID: string) {
      const list = await ctx.session.instructions.entry.list({ sessionID })
      return new Map(list.map((entry) => [entry.key, entry.value]))
    }

    async function pin(sessionID: string, ids: string[]) {
      if (ids.length === 0) return
      const available = (await ctx.skill.list()).data
      for (const id of ids) {
        const skill = available.find((item) => item.id === id)
        if (!skill) {
          console.error("skill-attach: skill not found", id)
          continue
        }
        try {
          const value = await entryValue(id, skill.content, skill.path)
          await ctx.session.instructions.entry.put({ sessionID, key: entryKey(id), value })
        } catch (error) {
          console.error("skill-attach: failed to pin skill", id, error)
        }
      }
    }

    async function unpin(sessionID: string, ids: string[]) {
      for (const id of ids) {
        try {
          await ctx.session.instructions.entry.remove({ sessionID, key: entryKey(id) })
        } catch (error) {
          console.error("skill-attach: failed to unpin skill", id, error)
        }
      }
    }

    async function setMode(sessionID: string, on: boolean) {
      try {
        await ctx.session.instructions.entry.put({ sessionID, key: MODE_KEY, value: modeValue(on) })
      } catch (error) {
        console.error("skill-attach: failed to save caveman mode", error)
      }
    }

    async function setLock(sessionID: string, lock: LockMode | null, hadLock: boolean) {
      try {
        if (lock) {
          await ctx.session.instructions.entry.put({ sessionID, key: LOCK_KEY, value: LOCK_NOTES[lock] })
          await ctx.session.update({ sessionID, permissions: LOCK_PERMISSIONS[lock] })
        } else {
          if (hadLock) await ctx.session.instructions.entry.remove({ sessionID, key: LOCK_KEY })
          await ctx.session.update({ sessionID, permissions: [] })
        }
      } catch (error) {
        console.error("skill-attach: failed to update workflow lock", lock, error)
      }
    }

    // After compaction, re-pin the always-on skills the session's agent should have.
    async function restore(sessionID: string) {
      try {
        const [present, session] = await Promise.all([entries(sessionID), ctx.session.get({ sessionID })])
        const cavemanOn = present.get(MODE_KEY) !== modeValue(false)
        if (!present.has(MODE_KEY)) await setMode(sessionID, cavemanOn)
        const wanted = alwaysSkills(session.agent, cavemanOn)
        await pin(sessionID, wanted.filter((id) => !present.has(entryKey(id))))
      } catch (error) {
        console.error("skill-attach: failed to restore pinned skills", error)
      }
    }

    void (async () => {
      try {
        for await (const event of ctx.event.subscribe({
          types: ["session.compaction.ended"],
          signal: controller.signal,
        })) {
          await restore(event.data.sessionID)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("skill-attach: event subscription failed", error)
        }
      }
    })()

    const registrations = await Promise.all([
      ctx.session.hook("prompt", async (event) => {
        const sessionID = event.sessionID

        let skillMatch: RegExpExecArray | null = null
        let lockDirective: LockDirective | null = null
        while (true) {
          const matchedLock = lockMarker.exec(event.prompt.text)
          if (matchedLock) {
            lockDirective = matchedLock[1] as LockDirective
            event.prompt.text = event.prompt.text.slice(0, matchedLock.index).trimEnd()
            continue
          }
          const matchedSkill = skillMarker.exec(event.prompt.text)
          if (matchedSkill) {
            skillMatch = matchedSkill
            event.prompt.text = event.prompt.text.slice(0, matchedSkill.index).trimEnd()
            continue
          }
          break
        }

        try {
          const [present, session] = await Promise.all([entries(sessionID), ctx.session.get({ sessionID })])
          const first = !present.has(MODE_KEY)
          const text = event.prompt.text.trimStart()
          const wasOn = present.get(MODE_KEY) !== modeValue(false)
          const on = cavemanOff.test(text) ? false : cavemanOn.test(text) ? true : wasOn

          const pinnedIDs = [...present.keys()].filter((key) => key.startsWith("skill.")).map((key) => key.slice(6))
          const always = alwaysSkills(session.agent, on)
          const command = skillMatch ? [...new Set(skillMatch[1].split(/\s+/).filter(Boolean))] : null

          const keep = new Set([...always, ...(command ?? pinnedIDs.filter((id) => !MANAGED_ALWAYS.has(id)))])
          const removed = pinnedIDs.filter((id) => !keep.has(id))
          // A command re-pins its own skills so their text is current.
          const added = [...keep].filter((id) => !pinnedIDs.includes(id) || command?.includes(id))

          await unpin(sessionID, removed)
          await pin(sessionID, added)
          if (first || on !== wasOn) await setMode(sessionID, on)

          const currentLock = parseLock(present.get(LOCK_KEY))
          const nextLock = resolveNextLock(currentLock, lockDirective, skillMatch !== null, text)
          const explicitLock =
            lockDirective === "ask" || lockDirective === "discuss" || lockDirective === "plan" || lockDirective === "fix"
          if (nextLock !== currentLock || explicitLock) {
            await setLock(sessionID, nextLock, present.has(LOCK_KEY))
          }
        } catch (error) {
          console.error("skill-attach: failed to update session state", error)
        }
      }),

      ctx.permission.hook("evaluate", async (event) => {
        if (event.action !== "edit") return
        const present = await entries(event.sessionID)
        const lock = parseLock(present.get(LOCK_KEY))
        if (lock !== "discuss" && lock !== "fix") return

        const session = await ctx.session.get({ sessionID: event.sessionID })
        const root = resolve(session.location.directory)
        const realRoot = await canonicalPath(root)

        if (lock === "discuss") {
          if (event.resources.length === 0) {
            event.effect = "deny"
            event.message = "Blocked by active /discuss lock: only docs/design/<slug>.md may be written."
            return
          }
          for (const resource of event.resources) {
            if (!(await isDiscussDesignTarget(root, realRoot, resource))) {
              event.effect = "deny"
              event.message = "Blocked by active /discuss lock: only docs/design/<slug>.md may be written."
              return
            }
          }
          return
        }

        if (event.resources.length === 0) {
          event.effect = "deny"
          event.message =
            "Blocked by active /fix lock: edits inside the original checkout require plan approval (approve r<N> or /approve)."
          return
        }
        for (const resource of event.resources) {
          if (!isAbsolute(resource)) {
            event.effect = "deny"
            event.message =
              "Blocked by active /fix lock: edits inside the original checkout require plan approval (approve r<N> or /approve)."
            return
          }
          const abs = resolve(resource)
          const canon = await canonicalPath(abs)
          if (isInside(root, abs) || isInside(realRoot, canon)) {
            event.effect = "deny"
            event.message =
              "Blocked by active /fix lock: edits inside the original checkout require plan approval (approve r<N> or /approve)."
            return
          }
        }
      }),

      ctx.tool.hook("execute.before", async (event) => {
        const normalized = event.tool.replaceAll(".", "_")
        const action = CODEMODE_GUARD[normalized]
        if (!action) return
        if (CODEMODE_TOOL_ACTION.has(normalized)) {
          await ctx.permission.assert({
            sessionID: event.sessionID,
            agent: event.agent,
            action: normalized,
            resources: ["*"],
            source: { type: "tool", messageID: event.messageID, id: event.id },
          })
        }
        await ctx.permission.assert({
          sessionID: event.sessionID,
          agent: event.agent,
          action,
          resources: [event.tool],
          source: { type: "tool", messageID: event.messageID, id: event.id },
        })
      }),

      ctx.session.hook("compaction", (event) => {
        if (!event.system.some((part) => part.text === compactionNote)) {
          event.system.push({ type: "text", text: compactionNote })
        }
      }),
    ])

    return async () => {
      controller.abort()
      await Promise.all(registrations.map((registration) => registration.dispose()))
    }
  },
})
