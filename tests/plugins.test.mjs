// Behavior of the plugins, driven through their hooks with a fake OpenCode context.

import assert from "node:assert/strict"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { homedir, tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { pathToFileURL } from "node:url"
import contextBudget from "../plugins/context-budget.ts"
import skillAttach from "../plugins/skill-attach.ts"

const SKILLS = ["caveman", "ponytail", "planning", "gate", "workflow", "commit", "gh", "fix", "worker"]
const PNG = Buffer.from("89504e470d0a1a0a", "hex")

const plan = (id) =>
  `Intro.\n\n## Plan: Example\nRevision: ${id}\n\n- [ ] T1 Keep *this* verbatim\n\n\`\`\`text\nGate: plan ${id}\nReady.\n\`\`\``
const assistant = (text, tokens = 1000) => ({
  type: "assistant",
  content: [{ type: "text", text }],
  tokens: { input: tokens, output: 0, reasoning: 0, cache: { read: 0, write: 0 } },
})
const approve = (input = "") => `Approval text.\n\nApproval input:\n${input}\n<!-- opencode:skill gate -->\n<!-- opencode:lock approve -->`

async function session(agent = "dev") {
  const hooks = {}
  const entries = new Map()
  const messages = []
  const log = []
  let permissions = []
  const ctx = {
    session: {
      hook: async (name, run) => ((hooks[name] = run), { dispose: async () => {} }),
      get: async () => ({ agent, location: { directory: "/repo" } }),
      context: async () => messages,
      update: async (input) => void (permissions = input.permissions),
      compact: async (input) => void log.push(["compact", input.delivery, entries.has("approved-plan")]),
      instructions: {
        entry: {
          list: async () => [...entries].map(([key, value]) => ({ key, value })),
          put: async ({ key, value }) => void entries.set(key, value),
          remove: async ({ key }) => void entries.delete(key),
        },
      },
    },
    skill: { list: async () => ({ data: SKILLS.map((id) => ({ id, content: `# ${id}`, path: id })) }) },
    event: { subscribe: async function* () {} },
    permission: { hook: async () => ({ dispose: async () => {} }), assert: async () => {} },
    tool: { hook: async () => ({ dispose: async () => {} }) },
  }
  await skillAttach.setup(ctx)
  return {
    entries,
    log,
    locked: () => permissions.some((rule) => rule.action === "edit" && rule.effect === "deny"),
    pins: () => [...entries.keys()].filter((key) => key.startsWith("skill.")).map((key) => key.slice(6)).sort(),
    reply: (text, tokens) => void messages.push(assistant(text, tokens)),
    async send(text, files) {
      const event = { sessionID: "ses_test", prompt: { text, files } }
      await hooks.prompt(event)
      messages.push({ type: "user", text: event.prompt.text, metadata: event.metadata })
      return event
    },
  }
}

const planCommand = "Plan it.\n<!-- opencode:skill planning gate -->\n<!-- opencode:lock plan -->"

for (const [name, reply] of [["approve r2", "approve r2"], ["/approve r2", approve("r2")], ["/approve", approve()]]) {
  test(`${name} unlocks edits, swaps the pins, and pins the plan`, async () => {
    const s = await session()
    await s.send(planCommand)
    assert.equal(s.locked(), true)
    assert.deepEqual(s.pins(), ["caveman", "gate", "planning", "ponytail"])
    s.reply(plan("r1"))
    await s.send("change T1")
    s.reply(plan("r2"))
    await s.send(reply)
    assert.equal(s.locked(), false)
    assert.deepEqual(s.pins(), ["caveman", "ponytail", "workflow"])
    assert.match(s.entries.get("approved-plan"), /^Approved: plan r2\./)
    assert.match(s.entries.get("approved-plan"), /## Plan: Example\nRevision: r2\n\n- \[ \] T1 Keep \*this\* verbatim$/)
    assert.deepEqual(s.log, [])
  })
}

test("a stale, unknown, quoted, or missing gate keeps edits locked", async () => {
  const s = await session()
  await s.send(planCommand)
  await s.send("approve r1")
  assert.equal(s.locked(), true, "no gate yet")
  s.reply(plan("r1"))
  s.reply(plan("r2"))
  s.reply("> Gate: plan r3\n\nThe text `Gate: plan r3` is only mentioned.")
  for (const reply of ["approve r1", "approve r3", approve("r9"), approve("c1"), "approve", "please approve r2"]) {
    await s.send(reply)
    assert.equal(s.locked(), true, reply)
    assert.equal(s.entries.has("approved-plan"), false, reply)
  }
  await s.send("approve r2")
  assert.equal(s.locked(), false)
})

test("a used gate cannot approve a later plan", async () => {
  const s = await session()
  await s.send(planCommand)
  s.reply(plan("r1"))
  await s.send("approve r1")
  await s.send(planCommand)
  assert.equal(s.entries.has("approved-plan"), false)
  await s.send("approve r1")
  assert.equal(s.locked(), true)
})

test("/approve without an ID needs exactly one gate in the last gate message", async () => {
  const s = await session()
  await s.send(planCommand)
  s.reply(`${plan("r1")}\n\nGate: commit c1`)
  await s.send(approve())
  assert.equal(s.locked(), true)
})

test(":brief keeps the lock and neither pins nor compacts", async () => {
  const s = await session()
  await s.send(planCommand)
  s.reply(plan("r1"), 90_000)
  await s.send("approve r1 :brief")
  await s.send(approve(":brief r1"))
  assert.equal(s.locked(), true)
  assert.equal(s.entries.has("approved-plan"), false)
  assert.deepEqual(s.log, [])
})

test("approval compacts only above 60K tokens, after pinning the plan", async () => {
  for (const [tokens, expected] of [[60_000, []], [60_001, [["compact", "steer", true]]]]) {
    const s = await session()
    await s.send(planCommand)
    s.reply(plan("r1"), tokens)
    await s.send("approve r1")
    assert.deepEqual(s.log, expected)
  }
})

for (const [skill, gate] of [["commit", "commit c1"], ["gh", "github g1"]]) {
  test(`/approve keeps ${skill} pinned for its own gate`, async () => {
    const s = await session()
    await s.send(`Go.\n<!-- opencode:skill ${skill} gate -->`)
    s.reply(`Gate: ${gate}`, 90_000)
    await s.send(approve())
    assert.deepEqual(s.pins(), ["caveman", skill, "gate", "ponytail"].sort())
    assert.equal(s.entries.has("approved-plan"), false)
    assert.deepEqual(s.log, [])
  })
}

test("a new command drops the approved plan; plain messages keep it", async () => {
  const s = await session()
  await s.send("Fix it.\n<!-- opencode:skill fix gate -->\n<!-- opencode:lock fix -->")
  s.reply(plan("r1"))
  await s.send("approve r1")
  assert.deepEqual(s.pins(), ["caveman", "fix", "ponytail", "workflow"])
  await s.send("continue")
  assert.equal(s.entries.has("approved-plan"), true)
  await s.send("Commit.\n<!-- opencode:skill commit gate -->")
  assert.equal(s.entries.has("approved-plan"), false)
})

test("a keep command adds its skills and preserves the lock and the plan", async () => {
  const s = await session()
  const worker = "Use workers.\n<!-- opencode:skill worker -->\n<!-- opencode:lock keep -->"
  await s.send(planCommand)
  await s.send(worker)
  assert.equal(s.locked(), true)
  assert.deepEqual(s.pins(), ["caveman", "gate", "planning", "ponytail", "worker"])
  s.reply(plan("r1"))
  await s.send("approve r1")
  await s.send(worker)
  assert.equal(s.locked(), false)
  assert.equal(s.entries.has("approved-plan"), true)
  assert.deepEqual(s.pins(), ["caveman", "ponytail", "worker", "workflow"])
})

test("attached images are pinned by a path that lasts", async () => {
  const folder = await mkdtemp(join(tmpdir(), "oc-image-"))
  const created = []
  try {
    const pasted = join(folder, "clipboard 1.png")
    await writeFile(pasted, PNG)
    const kept = join(homedir(), "Pictures", "mock up.png")
    const s = await session()
    await s.send("Look", [
      { uri: pathToFileURL(pasted).href },
      { uri: pathToFileURL(kept).href },
      { uri: "file:///repo/notes.md" },
    ])
    await s.send("And", [{ uri: `data:image/webp;base64,${Buffer.from("other").toString("base64")}` }])
    await s.send("Same", [{ uri: pathToFileURL(pasted).href }])
    const paths = s.entries.get("session-images").split("\n").filter((line) => line.startsWith("- ")).map((line) => line.slice(2))
    created.push(...paths.filter((path) => path.includes("/opencode/images/")))
    assert.equal(paths.length, 3)
    assert.match(paths[0], /\/opencode\/images\/[0-9a-f]{16}\.png$/)
    assert.deepEqual(await readFile(paths[0]), PNG)
    assert.equal(paths[1], kept)
    assert.match(paths[2], /\.webp$/)
  } finally {
    await Promise.all([folder, ...created].map((path) => rm(path, { recursive: true, force: true })))
  }
})

test("context-budget caps large windows and unpins the creation tools", async () => {
  const models = [
    { providerID: "p", id: "large", limit: { context: 1_000_000, output: 64_000 } },
    { providerID: "p", id: "split", limit: { context: 400_000, input: 272_000, output: 128_000 } },
    { providerID: "p", id: "small", limit: { context: 1_000_000, input: 128_000, output: 8_000 } },
    { providerID: "p", id: "unknown", limit: { context: 0, output: 0 } },
  ]
  const tools = {
    generate_image: { options: { codemode: { pinned: true, description: "keep" } } },
    generate_video: { options: { codemode: true } },
  }
  const transform = (editor) => ({ transform: async (run) => (run(editor), { dispose: async () => {} }) })
  await contextBudget.setup({
    model: transform({
      list: () => models,
      update: (_, id, run) => run(models.find((model) => model.id === id)),
    }),
    tool: transform({ update: (id, run) => run(tools[id]) }),
  })
  assert.deepEqual(
    models.map(({ limit }) => [limit.context, limit.input]),
    [[250_000, undefined], [250_000, 250_000], [1_000_000, 128_000], [0, undefined]],
  )
  assert.deepEqual(tools.generate_image.options.codemode, { pinned: false, description: "keep" })
  assert.deepEqual(tools.generate_video.options.codemode, { pinned: false })
})
