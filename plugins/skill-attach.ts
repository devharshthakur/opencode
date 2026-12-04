// Pin skills as session instruction entries so compaction never drops them.
// `caveman` and `ponytail` are pinned on a session's first prompt; a message
// starting with "stop caveman" or "normal mode" unpins caveman, and one starting
// with "caveman mode" or "/caveman" pins it again. A command's trailing
// `<!-- opencode:skill [<id>...] -->` marker replaces the previous command's
// skills; an empty marker clears them. Missing pins are restored after every
// compaction. Also requests compaction near the context threshold.
//
// The session's instruction entries are the only state: several plugin
// instances can serve one session, so nothing is cached in memory.

import { readdir } from "node:fs/promises"
import { dirname, isAbsolute, join } from "node:path"
import { Plugin } from "@opencode/plugin"

const CAVEMAN = "caveman"
const ALWAYS = [CAVEMAN, "ponytail"]
const MODE_KEY = "caveman-mode"
const COMPACTION_THRESHOLD = 180_000
const marker = /\n?<!--\s*opencode:skill((?:\s+[a-z0-9-]+)*)\s*-->\s*$/
const cavemanOff = /^(stop caveman|normal mode)\b/i
const cavemanOn = /^(caveman mode\b|\/caveman(?!\s+status\b)(\s|$))/i
const compactionNote =
  "Pinned skills (instruction entries keyed `skill.<id>`) survive compaction; do not restate them. " +
  "Under Important Context, list any skill loaded through the `skill` tool that the remaining work still needs, " +
  "so it can be loaded again."

const entryKey = (skillID: string) => `skill.${skillID}`
const modeValue = (on: boolean) => `Caveman mode: ${on ? "on" : "off"}`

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

const compactionRequested = new Set<string>()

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

    // After compaction, re-pin the always-on skills the session should have.
    async function restore(sessionID: string) {
      try {
        const present = await entries(sessionID)
        const cavemanOn = present.get(MODE_KEY) !== modeValue(false)
        if (!present.has(MODE_KEY)) await setMode(sessionID, cavemanOn)
        const wanted = cavemanOn ? ALWAYS : ALWAYS.filter((id) => id !== CAVEMAN)
        await pin(sessionID, wanted.filter((id) => !present.has(entryKey(id))))
      } catch (error) {
        console.error("skill-attach: failed to restore pinned skills", error)
      }
    }

    void (async () => {
      try {
        for await (const event of ctx.event.subscribe({
          types: ["session.deleted", "session.compaction.ended", "session.compaction.failed", "session.step.ended"],
          signal: controller.signal,
        })) {
          const sessionID = event.data.sessionID

          if (event.type === "session.deleted" || event.type === "session.compaction.failed") {
            compactionRequested.delete(sessionID)
            continue
          }

          if (event.type === "session.compaction.ended") {
            compactionRequested.delete(sessionID)
            await restore(sessionID)
            continue
          }

          const usage = event.data.tokens
          const contextTokens = usage.input + usage.cache.read
          if (contextTokens >= COMPACTION_THRESHOLD && !compactionRequested.has(sessionID)) {
            compactionRequested.add(sessionID)
            try {
              await ctx.session.compact({ sessionID })
            } catch (error) {
              compactionRequested.delete(sessionID)
              console.error("skill-attach: failed to request compaction", error)
            }
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("skill-attach: event subscription failed", error)
        }
      }
    })()

    await ctx.session.hook("prompt", async (event) => {
      const sessionID = event.sessionID

      const match = marker.exec(event.prompt.text)
      if (match) event.prompt.text = event.prompt.text.slice(0, match.index).trimEnd()

      try {
        const present = await entries(sessionID)
        const first = !present.has(MODE_KEY)
        const text = event.prompt.text.trimStart()
        const wasOn = present.get(MODE_KEY) !== modeValue(false)
        const on = cavemanOff.test(text) ? false : cavemanOn.test(text) ? true : wasOn

        const pinnedIDs = [...present.keys()].filter((key) => key.startsWith("skill.")).map((key) => key.slice(6))
        const always = on ? ALWAYS : ALWAYS.filter((id) => id !== CAVEMAN)
        const command = match ? [...new Set(match[1].split(/\s+/).filter(Boolean))] : null

        const keep = new Set([...always, ...(command ?? pinnedIDs.filter((id) => !ALWAYS.includes(id)))])
        const removed = pinnedIDs.filter((id) => !keep.has(id))
        // A command re-pins its own skills so their text is current.
        const added = [...keep].filter((id) => !pinnedIDs.includes(id) || command?.includes(id))

        await unpin(sessionID, removed)
        await pin(sessionID, added)
        if (first || on !== wasOn) await setMode(sessionID, on)
      } catch (error) {
        console.error("skill-attach: failed to update pinned skills", error)
      }
    })

    await ctx.session.hook("compaction", (event) => {
      if (!event.system.some((part) => part.text === compactionNote)) {
        event.system.push({ type: "text", text: compactionNote })
      }
    })

    return () => {
      controller.abort()
      compactionRequested.clear()
    }
  },
})
