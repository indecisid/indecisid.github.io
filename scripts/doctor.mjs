#!/usr/bin/env node
// Is this machine ready to work on the site? Checks each requirement and says
// how to fix what's wrong.
//
//   npm run doctor
//
// Plain JavaScript on purpose: it has to run on an old Node to tell you so.

import { spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const results = []

function check(name, fn) {
  try {
    const r = fn()
    results.push({ name, ok: r.ok, detail: r.detail, fix: r.fix })
  } catch (e) {
    results.push({ name, ok: false, detail: e.message })
  }
}

const run = (cmd, args) => spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8" })

// --- Node -------------------------------------------------------------------

const wanted = Number(readFileSync(path.join(ROOT, ".nvmrc"), "utf8").trim())
const major = Number(process.versions.node.split(".")[0])
check(`Node ${wanted} or newer`, () => ({
  ok: major >= wanted,
  detail: `found ${process.version}`,
  fix: `nvm install ${wanted}  (the repo's .nvmrc says ${wanted}; with nvm, "nvm use" picks it)`,
}))

// --- packages -----------------------------------------------------------------

check("packages installed (npm ci)", () => {
  if (!existsSync(path.join(ROOT, "node_modules")))
    return { ok: false, detail: "no node_modules", fix: "npm ci" }
  const r = run("npm", ["ls", "--depth=0", "--silent"])
  return {
    ok: r.status === 0,
    detail:
      r.status === 0 ? "match package-lock.json" : "missing or out of date",
    fix: "npm ci",
  }
})

// --- git ------------------------------------------------------------------------

check("git repository with a GitHub remote", () => {
  const r = run("git", ["remote", "get-url", "origin"])
  return {
    ok: r.status === 0 && r.stdout.includes("github.com"),
    detail: r.stdout.trim() || "no origin remote",
    fix: "git remote add origin https://github.com/<you>/<you>.github.io.git",
  }
})

// --- things that need the packages -------------------------------------------------

const packagesOk = results.every((r) => r.ok || !r.name.startsWith("packages"))
const nodeOk = major >= wanted

if (nodeOk && packagesOk) {
  check("Markdown rendering tests", () => {
    const r = run("node", ["--test", "tests/"])
    return {
      ok: r.status === 0,
      detail: r.status === 0 ? "all pass" : "failing (run: npm test)",
    }
  })

  check("no metadata in images", () => {
    const r = run("node", ["scripts/check-images.ts"])
    const out = (r.stdout + r.stderr).trim()
    return {
      ok: r.status === 0,
      detail: out.split("\n")[0].replace(/^[✓✗] /, ""),
      fix: "npm run check:images  (lists every file)",
    }
  })
}

// --- report -------------------------------------------------------------------------

let failed = 0
for (const r of results) {
  console.log(`${r.ok ? "✓" : "✗"} ${r.name}${r.detail ? `: ${r.detail}` : ""}`)
  if (!r.ok) {
    failed++
    if (r.fix) console.log(`    fix: ${r.fix}`)
  }
}
if (!nodeOk || !packagesOk)
  console.log(
    "\n(Some checks were skipped until Node and the packages are fixed.)"
  )
console.log(failed ? `\n${failed} problem(s).` : "\nAll good.")
process.exit(failed ? 1 : 0)
