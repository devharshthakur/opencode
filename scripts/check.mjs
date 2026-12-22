#!/usr/bin/env node
// Validate OpenCode config, agents, commands, skills, docs, and plugin types.

import { execFileSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { basename, dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const errors = []

const fail = (message) => errors.push(message)

function stripJsonc(source) {
  let out = ""
  let inString = false
  let escaped = false
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    const next = source[i + 1]
    if (inString) {
      out += ch
      if (escaped) escaped = false
      else if (ch === "\\") escaped = true
      else if (ch === '"') inString = false
      i += 1
      continue
    }
    if (ch === '"') {
      inString = true
      out += ch
      i += 1
      continue
    }
    if (ch === "/" && next === "/") {
      i += 2
      while (i < source.length && source[i] !== "\n") i += 1
      continue
    }
    if (ch === "/" && next === "*") {
      i += 2
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) i += 1
      i += 2
      continue
    }
    out += ch
    i += 1
  }
  return out.replace(/,\s*([}\]])/g, "$1")
}

function parseJsonc(relPath) {
  const fullPath = join(root, relPath)
  try {
    return JSON.parse(stripJsonc(readFileSync(fullPath, "utf8")))
  } catch (error) {
    fail(`${relPath}: invalid JSONC (${error.message})`)
    return null
  }
}

function walkFiles(dir) {
  const results = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") && entry.name !== ".vitepress") continue
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === "cache") continue
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) results.push(...walkFiles(fullPath))
    else if (entry.isFile()) results.push(fullPath)
  }
  return results
}

function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---\n?/)
  return match ? match[1] : null
}

function validateOpencodeConfig(relPath, { checkNoInlineSecrets }) {
  const config = parseJsonc(relPath)
  if (!config) return

  if (typeof config.model !== "string" || !config.model.trim()) {
    fail(`${relPath}: missing root "model"`)
  } else if (config.model.includes("#")) {
    fail(`${relPath}: root "model" must not include a #variant suffix (${config.model})`)
  }

  const compaction = config.compaction
  if (!compaction || compaction.auto !== true || !compaction.buffer) {
    fail(`${relPath}: expected native compaction with auto: true and buffer`)
  }

  const permissions = Array.isArray(config.permissions) ? config.permissions : []
  const idxExtAsk = permissions.findIndex(
    (r) => r?.action === "external_directory" && r?.resource === "*" && r?.effect === "ask",
  )
  for (const allowedDir of ["~/.config/opencode/skills/*", "/tmp/*", "/private/var/folders/*/*/T/*"]) {
    const idxAllow = permissions.findIndex(
      (r) => r?.action === "external_directory" && r?.resource === allowedDir && r?.effect === "allow",
    )
    if (idxExtAsk === -1 || idxAllow === -1 || idxAllow < idxExtAsk) {
      fail(`${relPath}: permissions must allow external_directory ${allowedDir} after external_directory * ask`)
    }
  }

  const policies = config.policies
  if (!Array.isArray(policies) || policies.length === 0) {
    fail(`${relPath}: missing "policies" array`)
  } else {
    for (const [index, rule] of policies.entries()) {
      if (
        !rule ||
        typeof rule.action !== "string" ||
        typeof rule.resource !== "string" ||
        (rule.effect !== "allow" && rule.effect !== "deny")
      ) {
        fail(`${relPath}: policies[${index}] must have action, resource, and effect allow|deny`)
      }
    }
    const idxEnvWild = policies.findIndex(
      (r) => r.action === "tool.use" && r.resource === "read:*.env.*" && r.effect === "deny",
    )
    const idxEnvExample = policies.findIndex(
      (r) => r.action === "tool.use" && r.resource === "read:*.env.example" && r.effect === "allow",
    )
    if (idxEnvWild === -1 || idxEnvExample === -1 || idxEnvExample < idxEnvWild) {
      fail(`${relPath}: policies must deny read:*.env.* and lift read:*.env.example after it`)
    }
    for (const required of [
      "read:*.env",
      "read:*service.json",
      "shell:git push --force*",
      "shell:git push -f *",
    ]) {
      const present = policies.some(
        (r) => r.action === "tool.use" && r.resource === required && r.effect === "deny",
      )
      if (!present) fail(`${relPath}: policies missing deny rule for tool.use ${required}`)
    }
  }

  if (checkNoInlineSecrets && config.mcp?.servers) {
    for (const [server, def] of Object.entries(config.mcp.servers)) {
      if (!def?.headers || typeof def.headers !== "object") continue
      for (const [header, value] of Object.entries(def.headers)) {
        if (typeof value === "string" && !value.includes("{env:")) {
          fail(`${relPath}: mcp.servers.${server}.headers.${header} must use {env:...}`)
        }
      }
    }
  }
}

// 1. Config files
validateOpencodeConfig("opencode.sample.jsonc", { checkNoInlineSecrets: true })
if (existsSync(join(root, "opencode.jsonc"))) {
  validateOpencodeConfig("opencode.jsonc", { checkNoInlineSecrets: false })
}
parseJsonc("package.json")
parseJsonc("tsconfig.json")

const cli = parseJsonc("cli.json")
if (cli) {
  if (cli.session?.permissions !== "prompt") {
    fail(`cli.json: session.permissions must be "prompt" (found ${JSON.stringify(cli.session?.permissions)})`)
  }
  if (
    cli.session?.verbosity != null &&
    !["low", "medium", "high"].includes(cli.session.verbosity)
  ) {
    fail(`cli.json: session.verbosity must be low, medium, or high (found ${JSON.stringify(cli.session.verbosity)})`)
  }
  if (
    cli.session?.submit_scroll != null &&
    !["bottom", "keep"].includes(cli.session.submit_scroll)
  ) {
    fail(
      `cli.json: session.submit_scroll must be bottom or keep (found ${JSON.stringify(cli.session.submit_scroll)})`,
    )
  }
  if (
    cli.diffs?.source != null &&
    !["branch", "committed", "working", "turn"].includes(cli.diffs.source)
  ) {
    fail(
      `cli.json: diffs.source must be branch, committed, working, or turn (found ${JSON.stringify(cli.diffs.source)})`,
    )
  }
}

// 2. Skills
const skillIDs = new Set()
const skillFiles = walkFiles(join(root, "skills")).filter((file) => basename(file) === "SKILL.md")
if (skillFiles.length === 0) fail("skills/: no SKILL.md files found")

for (const file of skillFiles) {
  const rel = relative(root, file)
  const content = readFileSync(file, "utf8")
  const fm = parseFrontmatter(content)
  if (!fm) {
    fail(`${rel}: missing YAML frontmatter`)
    continue
  }
  if (!/^name:\s*\S+/m.test(fm)) fail(`${rel}: missing frontmatter "name"`)
  if (!/^description:\s*\S+/m.test(fm)) fail(`${rel}: missing frontmatter "description"`)
  const id = basename(dirname(file))
  if (skillIDs.has(id)) fail(`${rel}: duplicate skill ID "${id}"`)
  skillIDs.add(id)
}

// 3. Agents
const agentFiles = readdirSync(join(root, "agents"))
  .filter((name) => name.endsWith(".md"))
  .sort()

for (const name of agentFiles) {
  const rel = join("agents", name)
  const content = readFileSync(join(root, rel), "utf8")
  const fm = parseFrontmatter(content)
  if (!fm) {
    fail(`${rel}: missing YAML frontmatter`)
    continue
  }
  if (!/^description:\s*\S+/m.test(fm)) fail(`${rel}: missing frontmatter "description"`)
  const modeMatch = fm.match(/^mode:\s*(primary|subagent)\s*$/m)
  if (!modeMatch) fail(`${rel}: missing valid frontmatter "mode" (primary|subagent)`)
  if (/experimental_image_generate/.test(content)) {
    fail(`${rel}: deprecated tool name experimental_image_generate (use generate_image)`)
  }

  if (name === "dev.md" && /action:\s*['"]?\*['"]?,\s*resource:\s*['"]?\*['"]?,\s*effect:\s*allow/.test(fm)) {
    fail("agents/dev.md: must not define a wildcard allow overriding global permissions")
  }

  if (modeMatch?.[1] === "subagent") {
    if (!/action:\s*['"]?\*['"]?,\s*resource:\s*['"]?\*['"]?,\s*effect:\s*deny/.test(fm)) {
      fail(`${rel}: subagent must start with a wildcard deny (* -> deny) allowlist`)
    }
    for (const pattern of ["*.env", "*service.json", "opencode.json*"]) {
      if (!fm.includes(pattern)) fail(`${rel}: subagent missing protected-file deny for ${pattern}`)
    }
    for (const pattern of ["~/.config/opencode/skills/*", "/tmp/*", "/private/var/folders/*/*/T/*"]) {
      if (!fm.includes(pattern)) fail(`${rel}: subagent missing external_directory allow for ${pattern}`)
    }
    const allowedSubagents = [
      ...fm.matchAll(
        /action:\s*['"]?subagent['"]?,\s*resource:\s*['"]?([^,'"\s}]+)['"]?,\s*effect:\s*allow/g,
      ),
    ].map((match) => match[1])
    const sameSet = (actual, expected) =>
      actual.length === expected.length &&
      [...actual].sort().every((item, index) => item === [...expected].sort()[index])
    const hasAllow = (action) => {
      const escaped = action.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      return new RegExp(`action:\\s*['"]?${escaped}['"]?,[^\\n]*effect:\\s*allow`).test(fm)
    }

    if (name === "explore.md" || name === "auditor.md" || name === "planner.md" || name === "verify.md") {
      if (!/^steps:\s*[1-9]\d*\s*$/m.test(fm)) {
        fail(`${rel}: read-only subagent must define a positive frontmatter "steps" cap`)
      }
      for (const forbidden of ["edit", "shell"]) {
        if (hasAllow(forbidden)) fail(`${rel}: read-only subagent must not allow ${forbidden}`)
      }
    }
    if (name === "explore.md" && allowedSubagents.length > 0) {
      fail(`${rel}: explore must remain a leaf subagent with no subagent allow rules`)
    }
    if (name === "auditor.md" || name === "planner.md" || name === "verify.md") {
      if (!sameSet(allowedSubagents, ["explore"])) {
        fail(`${rel}: depth-1 read-only specialist must allow only subagent explore (found ${JSON.stringify(allowedSubagents)})`)
      }
    }
    if (name === "auditor.md" || name === "planner.md") {
      if (!/action:\s*execute,\s*resource:\s*['"]?\*['"]?,\s*effect:\s*allow/.test(fm)) {
        fail(`${rel}: must allow execute for Code Mode Context7 lookups`)
      }
      if (!/action:\s*['"]?\*context7_\*['"]?,\s*resource:\s*['"]?\*['"]?,\s*effect:\s*allow/.test(fm)) {
        fail(`${rel}: must allow *context7_* for documentation lookups`)
      }
    }
    if (name === "implement.md" || name === "ui.md") {
      if (!/action:\s*execute,\s*resource:\s*['"]?\*['"]?,\s*effect:\s*allow/.test(fm)) {
        fail(`${rel}: worker must allow execute for Code Mode Context7 lookups`)
      }
      if (!/action:\s*['"]?\*context7_\*['"]?,\s*resource:\s*['"]?\*['"]?,\s*effect:\s*allow/.test(fm)) {
        fail(`${rel}: worker must allow *context7_* for documentation lookups`)
      }
      if (!sameSet(allowedSubagents, ["explore"])) {
        fail(`${rel}: worker must allow only subagent explore (found ${JSON.stringify(allowedSubagents)})`)
      }
      for (const forbidden of ["question", "browser", "browse_*", "chrome-devtools_*"]) {
        if (hasAllow(forbidden)) {
          fail(`${rel}: worker must not allow ${forbidden}`)
        }
      }
    }
    if (name === "lead.md") {
      if (!/action:\s*execute,\s*resource:\s*['"]?\*['"]?,\s*effect:\s*allow/.test(fm)) {
        fail(`${rel}: lead must allow execute for Code Mode Context7 lookups`)
      }
      if (!/action:\s*['"]?\*context7_\*['"]?,\s*resource:\s*['"]?\*['"]?,\s*effect:\s*allow/.test(fm)) {
        fail(`${rel}: lead must allow *context7_* for documentation lookups`)
      }
      if (!hasAllow("shell")) {
        fail(`${rel}: lead must allow shell for read-only preflight, diffs, and validation checks`)
      }
      if (!sameSet(allowedSubagents, ["explore", "implement", "ui", "verify"])) {
        fail(
          `${rel}: lead must allow only subagents explore, implement, ui, verify (found ${JSON.stringify(allowedSubagents)})`,
        )
      }
      for (const forbidden of ["edit", "question", "browser", "browse_*", "chrome-devtools_*"]) {
        if (hasAllow(forbidden)) {
          fail(`${rel}: lead must not allow ${forbidden}`)
        }
      }
    }
  }
}

// 4. Commands
const skillMarker = /\n?<!--\s*opencode:skill((?:\s+[a-z0-9-]+)*)\s*-->\s*$/
const lockMarker = /\n?<!--\s*opencode:lock\s+(ask|discuss|plan|fix|keep|approve)\s*-->\s*$/
const invalidLockMarker = /<!--\s*opencode:lock\b[^>]*-->/
const expectedLocks = {
  "ask.md": "ask",
  "discuss.md": "discuss",
  "plan.md": "plan",
  "improve.md": "plan",
  "setup.md": "plan",
  "create:skill.md": "plan",
  "fix.md": "fix",
  "use:worker.md": "keep",
  "approve.md": "approve",
}

const commandFiles = readdirSync(join(root, "commands"))
  .filter((name) => name.endsWith(".md"))
  .sort()

const projectCommandDir = join(root, ".opencode", "commands")
const projectCommandFiles = existsSync(projectCommandDir)
  ? readdirSync(projectCommandDir)
      .filter((name) => name.endsWith(".md"))
      .sort()
  : []

function validateCommandFile(dirRel, name, { checkExpectedLock }) {
  const rel = join(dirRel, name)
  const content = readFileSync(join(root, rel), "utf8")
  const fm = parseFrontmatter(content)
  if (!fm || !/^description:\s*\S+/m.test(fm)) fail(`${rel}: missing frontmatter "description"`)

  let rest = content
  let foundSkill = null
  let foundLock = null
  while (true) {
    const matchedLock = lockMarker.exec(rest)
    if (matchedLock) {
      foundLock = matchedLock[1]
      rest = rest.slice(0, matchedLock.index).trimEnd()
      continue
    }
    const matchedSkill = skillMarker.exec(rest)
    if (matchedSkill) {
      foundSkill = matchedSkill[1].split(/\s+/).filter(Boolean)
      rest = rest.slice(0, matchedSkill.index).trimEnd()
      continue
    }
    break
  }

  if (foundSkill === null) {
    fail(`${rel}: missing trailing <!-- opencode:skill ... --> marker`)
  } else {
    for (const id of foundSkill) {
      if (!skillIDs.has(id)) fail(`${rel}: references unknown skill "${id}"`)
    }
  }

  if (invalidLockMarker.test(rest)) {
    fail(`${rel}: malformed or non-trailing <!-- opencode:lock ... --> marker`)
  }

  if (checkExpectedLock) {
    const expectedLock = expectedLocks[name] ?? null
    if (foundLock !== expectedLock) {
      fail(`${rel}: expected lock marker ${JSON.stringify(expectedLock)}, found ${JSON.stringify(foundLock)}`)
    }
  }

  if (dirRel === "commands" && name === "approve.md" && !/\nApproval input:\n\$ARGUMENTS\b/.test(content)) {
    fail("commands/approve.md: must place $ARGUMENTS under an `Approval input:` line")
  }
}

for (const name of commandFiles) validateCommandFile("commands", name, { checkExpectedLock: true })
for (const name of projectCommandFiles) validateCommandFile(join(".opencode", "commands"), name, { checkExpectedLock: false })

// 5. Markdown links and explicit skill-load checks across prompts
const builtinSkillIDs = new Set(["opencode"])
const promptFiles = [
  join(root, "AGENTS.md"),
  ...agentFiles.map((name) => join(root, "agents", name)),
  ...commandFiles.map((name) => join(root, "commands", name)),
  ...projectCommandFiles.map((name) => join(projectCommandDir, name)),
  ...walkFiles(join(root, "skills")).filter((file) => file.endsWith(".md")),
]

function stripCodeBlocks(source) {
  return source.replace(/```[\s\S]*?```|````[\s\S]*?````/g, "")
}

function headingSlugs(source) {
  const slugs = new Set()
  for (const match of stripCodeBlocks(source).matchAll(/^#{1,6}\s+(.+)$/gm)) {
    const slug = match[1]
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
    if (slug) slugs.add(slug)
  }
  return slugs
}

for (const file of promptFiles) {
  const rel = relative(root, file)
  const content = stripCodeBlocks(readFileSync(file, "utf8"))

  for (const match of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const target = match[1].trim()
    if (!target || /^(https?:|mailto:|#|<)/.test(target)) continue
    const [rawPath, anchor] = target.split("#")
    const resolved = resolve(dirname(file), rawPath)
    if (!existsSync(resolved)) {
      fail(`${rel}: broken relative link "${target}"`)
      continue
    }
    if (anchor && resolved.endsWith(".md")) {
      const slugs = headingSlugs(readFileSync(resolved, "utf8"))
      if (!slugs.has(anchor)) {
        fail(`${rel}: broken anchor "#${anchor}" in "${target}"`)
      }
    }
  }

  for (const match of content.matchAll(/\bLoad\s+`([a-z0-9-]+)`/g)) {
    const id = match[1]
    if (!skillIDs.has(id) && !builtinSkillIDs.has(id)) {
      fail(`${rel}: references unknown skill "${id}" in Load directive`)
    }
  }
}

// 6. Docs case-insensitive AGENTS.md guard
for (const file of walkFiles(join(root, "docs"))) {
  if (/^agents\.md$/i.test(basename(file))) {
    fail(`${relative(root, file)}: rename to avoid macOS case-insensitive AGENTS.md auto-injection`)
  }
}

// 7. skill-attach plugin locks, pins, and v2.6 Code Mode guards
const skillAttach = readFileSync(join(root, "plugins", "skill-attach.ts"), "utf8")
const lockSection = skillAttach.match(/const LOCK_PERMISSIONS[\s\S]*?\n\}/)?.[0] ?? ""
for (const mode of ["ask", "discuss", "plan", "fix"]) {
  const modeBlock = lockSection.match(new RegExp(`${mode}:\\s*\\[[\\s\\S]*?\\]`))?.[0] ?? ""
  for (const worker of ["implement", "ui", "lead"]) {
    if (!new RegExp(`action:\\s*"subagent",\\s*resource:\\s*"${worker}",\\s*effect:\\s*"deny"`).test(modeBlock)) {
      fail(`plugins/skill-attach.ts: LOCK_PERMISSIONS.${mode} must deny subagent "${worker}"`)
    }
  }
}
const guardBlock = skillAttach.match(/const CODEMODE_GUARD[\s\S]*?\n\}/)?.[0] ?? ""
for (const tool of [
  "opencode_worktree_create",
  "opencode_worktree_remove",
  "opencode_worktree_list",
  "opencode_session_create",
  "opencode_session_prompt",
  "opencode_session_move",
  "opencode_session_interrupt",
  "opencode_session_rename",
  "automation_create",
  "automation_update",
  "automation_delete",
  "automation_pause",
  "automation_resume",
  "automation_list",
]) {
  if (!new RegExp(`\\b${tool}:\\s*"(edit|read)"`).test(guardBlock)) {
    fail(`plugins/skill-attach.ts: CODEMODE_GUARD missing "${tool}"`)
  }
}
const actionBlock = skillAttach.match(/const CODEMODE_TOOL_ACTION[\s\S]*?\n\]\)/)?.[0] ?? ""
for (const tool of [
  "opencode_session_create",
  "opencode_session_prompt",
  "opencode_session_interrupt",
  "automation_create",
  "automation_update",
  "automation_delete",
  "automation_pause",
  "automation_resume",
  "automation_list",
]) {
  if (!actionBlock.includes(`"${tool}"`)) {
    fail(`plugins/skill-attach.ts: CODEMODE_TOOL_ACTION missing "${tool}"`)
  }
}
if (!/const WORKFLOW_AGENTS\s*=\s*new Set\(\[[^\]]*"lead"/.test(skillAttach)) {
  fail('plugins/skill-attach.ts: WORKFLOW_AGENTS must include "lead"')
}
const handoffAgents = skillAttach.match(/const HANDOFF_AGENTS\s*=\s*new Set\(\[[^\]]*\]\)/)?.[0] ?? ""
for (const agent of ["lead", "auditor"]) {
  if (!handoffAgents.includes(`"${agent}"`)) {
    fail(`plugins/skill-attach.ts: HANDOFF_AGENTS must include "${agent}"`)
  }
}

// 8. TypeScript check for plugins
function runTypecheck() {
  const candidates = [
    ["tsc", ["--noEmit"]],
    ["bun", ["check", "--no-script"]],
  ]
  for (const [cmd, args] of candidates) {
    try {
      execFileSync(cmd, args, { cwd: root, stdio: "pipe" })
      return `${cmd} ${args.join(" ")}`
    } catch (error) {
      if (error.code === "ENOENT") continue
      const output = `${error.stdout?.toString() ?? ""}${error.stderr?.toString() ?? ""}`.trim()
      fail(`Typecheck failed (${cmd} ${args.join(" ")}):\n${output}`)
      return `${cmd} ${args.join(" ")}`
    }
  }
  return null
}

const typechecker = runTypecheck()

// 9. Behavior tests for the plugins and the commit script
try {
  execFileSync(
    process.execPath,
    ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--test", "--test-reporter=dot", "tests/*.test.mjs"],
    { cwd: root, stdio: "pipe" },
  )
} catch (error) {
  fail(`Tests failed:\n${error.stdout?.toString() ?? ""}${error.stderr?.toString() ?? error.message}`.trim())
}

if (errors.length > 0) {
  console.error(`oc check failed (${errors.length} issue${errors.length === 1 ? "" : "s"}):`)
  for (const message of errors) console.error(`- ${message}`)
  process.exit(1)
}

console.log(
  `oc check passed: ${agentFiles.length} agents, ${commandFiles.length} commands` +
    (projectCommandFiles.length > 0 ? ` (+${projectCommandFiles.length} project)` : "") +
    `, ${skillIDs.size} skills, tests` +
    (typechecker ? `, typecheck via \`${typechecker}\`` : " (typecheck skipped: neither tsc nor bun found)"),
)
