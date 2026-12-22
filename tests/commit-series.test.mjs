// skills/commit/scripts/series.py against real temporary repositories.

import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const script = fileURLToPath(new URL("../skills/commit/scripts/series.py", import.meta.url))

function repository(t) {
  const dir = mkdtempSync(join(tmpdir(), "oc-series-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  // Keep the user's Git config, hooks, and stored series out of the test.
  const env = { ...process.env, TMPDIR: join(dir, ".git"), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" }
  const git = (...args) => execFileSync("git", args, { cwd: dir, env, encoding: "utf8" }).trim()
  const write = (path, text) => writeFileSync(join(dir, path), text)
  git("init", "--quiet")
  git("config", "user.name", "Test")
  git("config", "user.email", "test@example.com")
  write("a.txt", "a\n")
  write("b.txt", "b\n")
  git("add", ".")
  git("commit", "--quiet", "-m", "chore: start")
  const run = (command, series) => {
    const result = spawnSync("python3", [script, ...command.split(" ")], { cwd: dir, env, encoding: "utf8", input: series ? JSON.stringify(series) : "" })
    return { code: result.status, text: result.stdout + result.stderr }
  }
  return { dir, git, write, run, count: () => Number(git("rev-list", "--count", "HEAD")) }
}

const one = (...paths) => ({ commits: [{ message: "feat: change files", paths }] })

test("proposes, then applies the exact series in order", (t) => {
  const r = repository(t)
  r.write("a.txt", "changed\n")
  r.write("new file.txt", "new\n")
  r.git("rm", "--quiet", "b.txt")
  const series = {
    commits: [
      { message: "feat(core)!: add `x|y`\n\nWhy it matters.\n\nRefs #1", paths: ["a.txt", "new file.txt"] },
      { message: "chore: drop b", paths: ["b.txt"] },
    ],
  }
  const proposal = r.run("propose c1", series)
  assert.equal(proposal.code, 0, proposal.text)
  assert.ok(proposal.text.includes("| 1 | feat(core)! | add `x\\|y` | Why it matters.<br><br>Refs #1 | 2 |"))
  assert.match(proposal.text, /\n\nGate: commit c1\n/)
  assert.equal(r.count(), 1)

  const result = r.run("apply c1")
  assert.equal(result.code, 0, result.text)
  assert.match(result.text, /\| Remaining \| clean \|/)
  assert.equal(r.git("log", "-1", "--skip=1", "--format=%B"), series.commits[0].message)
  assert.equal(r.git("log", "-1", "--format=%s"), "chore: drop b")
  assert.equal(r.run("apply c1").code, 3, "a series is used once")
})

test("auto applies without a gate and reports files left out", (t) => {
  const r = repository(t)
  r.write("a.txt", "changed\n")
  r.write("b.txt", "changed\n")
  const table = r.run("propose c1 --no-gate", { ...one("a.txt"), leave: ["b.txt"] })
  assert.match(table.text, /\| 1 \| feat \| change files \|/)
  assert.doesNotMatch(table.text, /Gate:/, "the `/gh` gate shows this table")
  const result = r.run("auto c1", { ...one("a.txt"), leave: ["b.txt"] })
  assert.equal(result.code, 0, result.text)
  assert.doesNotMatch(result.text, /Gate:/)
  assert.match(result.text, /\| Remaining \| `b.txt` \(M\) \|/)
  assert.equal(r.count(), 2)
})

test("stops when files change after the proposal", (t) => {
  for (const change of [(r) => r.write("a.txt", "again\n"), (r) => r.write("late.txt", "late\n")]) {
    const r = repository(t)
    r.write("a.txt", "changed\n")
    assert.equal(r.run("propose c1", one("a.txt")).code, 0)
    change(r)
    const result = r.run("apply c1")
    assert.equal(result.code, 3)
    assert.match(result.text, /changed since the proposal/)
    assert.equal(r.count(), 1)
  }
})

test("rejects unassigned, partly staged, and foreign staged paths", (t) => {
  const r = repository(t)
  r.write("a.txt", "changed\n")
  r.write("b.txt", "changed\n")
  assert.match(r.run("propose c1", one("a.txt")).text, /`b.txt` is not assigned/)
  r.git("add", "b.txt")
  assert.match(r.run("propose c1", { ...one("a.txt"), leave: ["b.txt"] }).text, /`b.txt` is staged but outside/)
  r.write("b.txt", "changed again\n")
  assert.match(r.run("propose c1", one("a.txt", "b.txt")).text, /`b.txt` is partly staged/)
  assert.equal(r.count(), 1)
})

test("stops when a commit has more files than the limit", (t) => {
  const r = repository(t)
  r.write("a.txt", "changed\n")
  r.write("b.txt", "changed\n")
  for (const command of ["propose c1", "auto c1"]) {
    const result = r.run(command, { ...one("a.txt", "b.txt"), max: 1 })
    assert.equal(result.code, 3)
    assert.match(result.text, /commit 1 has 2 files, over the limit of 1/)
  }
  for (const max of [0, -1, 1.5, "2", true]) {
    assert.match(r.run("propose c1", { ...one("a.txt", "b.txt"), max }).text, /"max" must be a positive integer/)
  }
  assert.equal(r.count(), 1)
  assert.equal(r.run("auto c1", { ...one("a.txt", "b.txt"), max: 2 }).code, 0)
  assert.equal(r.count(), 2)
})

test("stops for a likely secret without printing it", (t) => {
  const r = repository(t)
  const secret = `ghp_${"a1B2".repeat(9)}`
  r.write("a.txt", `a\ntoken ${secret}\n`)
  r.write(".env", "X=1\n")
  const result = r.run("propose c1", one("a.txt", ".env"))
  assert.equal(result.code, 3)
  assert.match(result.text, /`a.txt:2` \(GitHub token\)/)
  assert.match(result.text, /`.env` \(secret file name\)/)
  assert.ok(!result.text.includes(secret))
  assert.equal(r.run("propose c1", { ...one("a.txt", ".env"), not_secret: ["a.txt", ".env"] }).code, 0)
})

test("a failing hook stops the series and leaves the index as it was", (t) => {
  const r = repository(t)
  const hook = join(r.dir, ".git", "hooks", "pre-commit")
  writeFileSync(hook, "#!/bin/sh\necho hook says no\ngit diff --cached --name-only | grep -q new.txt && exit 1\nexit 0\n")
  chmodSync(hook, 0o755)
  r.write("a.txt", "changed\n")
  r.write("new.txt", "new\n")
  const result = r.run("auto c1", {
    commits: [
      { message: "feat: first", paths: ["a.txt"] },
      { message: "feat: second", paths: ["new.txt"] },
    ],
  })
  assert.equal(result.code, 3)
  assert.match(result.text, /\| 1 \| feat \| first \| - \| 1 \|/)
  assert.match(result.text, /\| Blocked \| the commit or a hook failed: hook says no \|/)
  assert.equal(r.count(), 2)
  assert.equal(r.git("status", "--porcelain"), "?? new.txt")
})
