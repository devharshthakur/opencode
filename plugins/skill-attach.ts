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
// the previous command's skills; an empty marker clears them, and `keep` and
// `approve` commands add to them. A trailing
// `<!-- opencode:lock ask|discuss|plan|fix|keep|approve -->` marker enforces
// or updates that workflow's write/execution boundary. Missing pins are
// restored after every compaction.
//
// An approval (`approve <id>` or `/approve`) counts only when it matches the latest
// pending gate in the conversation. A matched plan gate unlocks edits, swaps the
// planning skills for `workflow`, pins the plan verbatim, and compacts a large
// session first. Attached images are pinned by path so they can be reopened after
// compaction.
//
// Session instruction entries are the only state: several plugin instances can
// serve one session, so nothing is cached in memory.

import { createHash } from "node:crypto"
import { mkdir, readdir, readFile, realpath, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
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
const PLAN_KEY = "approved-plan"
const IMAGES_KEY = "session-images"
// Prompt metadata marking where earlier plan gates stop counting as pending.
const BOUNDARY = "skill-attach.gate-boundary"
// Skills that only matter until a plan is approved.
const PLANNING_SKILLS = new Set(["planning", "gate", "codebase-improve"])
// Approving a plan in a session larger than this compacts it first.
const APPROVAL_COMPACT_TOKENS = 60_000

const skillMarker = /\n?<!--\s*opencode:skill((?:\s+[a-z0-9-]+)*)\s*-->\s*$/
const lockMarker = /\n?<!--\s*opencode:lock\s+(ask|discuss|plan|fix|keep|approve)\s*-->\s*$/
const approvalInputPattern = /\nApproval input:(?:\n([\s\S]*))?$/
const cavemanOff = /^(stop caveman|normal mode)\b/i
const cavemanOn = /^(caveman mode\b|\/caveman(?!\s+status\b)(\s|$))/i
const plainApprove = /^approve\s+(?=[a-z]\d+\b)/i
const briefFlag = /(?:^|\s):brief(?:\s|$)/i
const gateID = /^[a-z]\d+\b/i
const gateLine = /^[ \t*_`]*Gate:[ \t]+(?:plan[ \t]+(r\d+)|commit[ \t]+(c\d+)|github[ \t]+(g\d+))[ \t*_`]*$/gim
const imageFile = /\.(png|jpe?g|gif|webp)$/i
const imageData = /^data:image\/(png|jpeg|gif|webp)[^,]*;base64,/i
const discussDesignFile = /^docs\/design\/[^/]+\.md$/

const compactionNote =
  "Pinned instruction entries (`skill.<id>`, `approved-plan`, `session-images`) survive compaction; do not restate them. " +
  "Under Important Context, list any skill loaded through the `skill` tool that the remaining work still needs, " +
  "so it can be loaded again."

type LockMode = "ask" | "discuss" | "plan" | "fix"
type LockDirective = LockMode | "keep" | "approve"
type SessionMessage = Awaited<ReturnType<Plugin.Context["session"]["context"]>>[number]
type Approval = { readonly id: string | null; readonly brief: boolean }
type Gate = { readonly id: string; readonly text: string }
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

// The approval a prompt carries, or null. `/approve` may omit the gate ID; plain text may not.
function parseApproval(directive: LockDirective | null, text: string): Approval | null {
  const input = directive === "approve" ? (approvalInputPattern.exec(text)?.[1] ?? "") : text.replace(plainApprove, "")
  if (directive !== "approve" && input === text) return null
  const id = input.split(/\s+/).find((word) => gateID.test(word))
  return { id: id ? gateID.exec(id)![0].toLowerCase() : null, brief: briefFlag.test(input) }
}

// The gate an approval binds to: the latest gate of that kind, and only if the ID matches.
// Without an ID, the last gate-presenting message must hold exactly one gate.
function pendingGate(messages: readonly SessionMessage[], id: string | null): Gate | null {
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index]
    if (message.type === "user" && message.metadata?.[BOUNDARY]) return null
    if (message.type !== "assistant") continue
    const text = message.content.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n")
    const ids = [...new Set([...text.matchAll(gateLine)].map((match) => (match[1] ?? match[2] ?? match[3]).toLowerCase()))]
    if (ids.length === 0) continue
    if (id === null) return ids.length === 1 ? { id: ids[0], text } : null
    if (ids.some((item) => item[0] === id[0])) return ids.includes(id) ? { id, text } : null
  }
  return null
}

// The plan as presented, without its gate block.
function planBody(text: string): string {
  const gate = text.search(new RegExp(gateLine.source, "im"))
  const start = text.search(/^#{1,6}[ \t]+Plan:/m)
  return text
    .slice(start === -1 || start > gate ? 0 : start, gate)
    .replace(/\n[ \t]*```\w*\s*$/, "")
    .trim()
}

// Size of the last model request plus its reply, as OpenCode measures it.
function contextTokens(messages: readonly SessionMessage[]): number {
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index]
    if (message.type === "compaction") return 0
    if (message.type !== "assistant" || !message.tokens) continue
    const { input, output, reasoning, cache } = message.tokens
    return input + output + reasoning + cache.read + cache.write
  }
  return 0
}

function resolveNextLock(
  currentLock: LockMode | null,
  directive: LockDirective | null,
  hasSkillMarker: boolean,
  planApproved: boolean,
): LockMode | null {
  if (directive === "ask" || directive === "discuss" || directive === "plan" || directive === "fix") {
    return directive
  }
  if (planApproved && (currentLock === "plan" || currentLock === "fix")) return null
  if (directive === "keep" || directive === "approve") return currentLock
  return hasSkillMarker ? null : currentLock
}

type PromptFile = { readonly uri: string; readonly source?: { readonly type: string; readonly uri?: string } }

// A path the agent can reopen. Pasted images, including the short-lived files that
// clients and macOS put in the system temp folder, are copied to the OpenCode temp folder.
async function imagePath(file: PromptFile): Promise<string | null> {
  const url = [file.source?.uri, file.uri].find((uri) => uri?.startsWith("file:"))
  const inline = imageData.exec(file.uri)
  const path = url ? fileURLToPath(new URL(url)) : null
  if (path ? !imageFile.test(path) : !inline) return null

  const temp = await canonicalPath(tmpdir())
  const folder = join(temp, "opencode", "images")
  if (path) {
    const canon = await canonicalPath(path)
    if (!isInside(temp, canon) || isInside(folder, canon)) return path
  }
  const bytes = inline ? Buffer.from(file.uri.slice(inline[0].length), "base64") : await readFile(path!)
  const extension = path ? extname(path).toLowerCase() : `.${inline![1].toLowerCase()}`
  const target = join(folder, createHash("sha256").update(bytes).digest("hex").slice(0, 16) + extension)
  await mkdir(folder, { recursive: true, mode: 0o700 })
  await writeFile(target, bytes, { mode: 0o600 })
  return target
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

    async function pinImages(sessionID: string, files: readonly PromptFile[], pinned: unknown) {
      const known = typeof pinned === "string" ? pinned.split("\n").filter((line) => line.startsWith("- ")) : []
      const lines = new Set(known)
      for (const file of files) {
        try {
          const path = await imagePath(file)
          if (path) lines.add(`- ${path}`)
        } catch (error) {
          console.error("skill-attach: failed to keep attached image", error)
        }
      }
      if (lines.size === known.length) return
      const value = [
        "Images attached in this session. Compaction keeps only a short description of them; reopen one with `read` when visual detail matters.",
        ...lines,
      ].join("\n")
      await ctx.session.instructions.entry.put({ sessionID, key: IMAGES_KEY, value })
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

          const approval = parseApproval(lockDirective, text)
          const messages = approval ? await ctx.session.context({ sessionID }) : []
          const gate = approval ? pendingGate(messages, approval.id) : null
          const planApproved = gate !== null && gate.id.startsWith("r") && !approval?.brief

          const pinnedIDs = [...present.keys()].filter((key) => key.startsWith("skill.")).map((key) => key.slice(6))
          const always = alwaysSkills(session.agent, on)
          const marked = skillMatch ? [...new Set(skillMatch[1].split(/\s+/).filter(Boolean))] : []
          const current = pinnedIDs.filter((id) => !MANAGED_ALWAYS.has(id))
          // `/approve` and `/use:worker` continue the current workflow: they add to its skills instead of replacing them.
          const continues = lockDirective === "approve" || lockDirective === "keep"
          const command = skillMatch && !continues ? marked : null

          const wanted = command ?? [...current, ...marked]
          const keep = new Set([
            ...always,
            ...(planApproved ? [...wanted.filter((id) => !PLANNING_SKILLS.has(id)), WORKFLOW] : wanted),
          ])
          const removed = pinnedIDs.filter((id) => !keep.has(id))
          // A command re-pins its own skills so their text is current.
          const added = [...keep].filter((id) => !pinnedIDs.includes(id) || command?.includes(id))

          await unpin(sessionID, removed)
          await pin(sessionID, added)
          if (first || on !== wasOn) await setMode(sessionID, on)

          const currentLock = parseLock(present.get(LOCK_KEY))
          const nextLock = resolveNextLock(currentLock, lockDirective, skillMatch !== null, planApproved)
          const explicitLock =
            lockDirective === "ask" || lockDirective === "discuss" || lockDirective === "plan" || lockDirective === "fix"
          if (nextLock !== currentLock || explicitLock) {
            await setLock(sessionID, nextLock, present.has(LOCK_KEY))
          }

          if (event.prompt.files?.length) await pinImages(sessionID, event.prompt.files, present.get(IMAGES_KEY))

          if (explicitLock || planApproved) event.metadata = { ...event.metadata, [BOUNDARY]: true }
          if (planApproved) {
            const value = `Approved: plan ${gate.id}. The user approved exactly this revision, quoted verbatim:\n\n${planBody(gate.text)}`
            await ctx.session.instructions.entry.put({ sessionID, key: PLAN_KEY, value })
            // A steered compaction runs before this prompt, which then stays verbatim after the summary.
            if (contextTokens(messages) > APPROVAL_COMPACT_TOKENS) {
              await ctx.session.compact({ sessionID, delivery: "steer" })
            }
          } else if (command && present.has(PLAN_KEY)) {
            await ctx.session.instructions.entry.remove({ sessionID, key: PLAN_KEY })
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
