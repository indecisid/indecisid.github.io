// Publish Obsidian notes to the site.
//
//   npm run publish               process notes, build, commit src/content, push
//   npm run publish -- --dry-run  show what would change; write nothing
//   npm run publish -- --no-push  write files into src/content, but don't build/commit/push
//   npm run publish -- --ui       for the keyboard shortcut: build, open a local preview,
//                                 ask Publish/Cancel in a dialog, then commit+push or undo
//
// Notes live in <vault>/site/<section>/*.md (vault defaults to ~/notes, override
// with SITE_VAULT). Each note becomes src/content/<section>/<slug>/index.md, with
// its photos copied next to it after stripping ALL metadata (EXIF, GPS, XMP...).
// Everything is prepared in a staging folder first: if any note or photo fails,
// nothing in src/content changes.
//
// The site folder is mirrored: delete a note (or mark it `draft: true`) and its
// post is removed on the next publish.

import { execFileSync, spawn, spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import fs from "node:fs/promises"
import http from "node:http"
import type { AddressInfo } from "node:net"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import YAML from "yaml"

// --- config ---------------------------------------------------------------

/** Vault subfolder name -> content collection folder. Add sections here. */
const SECTIONS: Record<string, string> = {
  blog: "blog",
}

/** Frontmatter keys copied to the site. Anything else in a note's properties stays private. */
const PUBLIC_KEYS = ["title", "date", "description", "tags"] as const

const MAX_IMAGE_SIDE = 2400
const IMAGE_EXTS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".avif",
  ".heic",
  ".heif",
])

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const CONTENT_DIR = path.join(ROOT, "src", "content")
const STAGING_DIR = path.join(ROOT, ".publish-staging")
const VAULT = path.resolve(
  (process.env.SITE_VAULT ?? "~/notes").replace(/^~(?=$|\/)/, os.homedir())
)
const SITE_DIR = path.join(VAULT, "site")

const args = new Set(process.argv.slice(2))
const DRY_RUN = args.has("--dry-run")
const NO_PUSH = args.has("--no-push")
const ALLOW_EMPTY = args.has("--allow-empty")
const UI = args.has("--ui")
const OPTIONS = ["--dry-run", "--no-push", "--allow-empty", "--ui"]
const LOCK_FILE = path.join(ROOT, ".publish.lock")

// --- helpers --------------------------------------------------------------

class PublishError extends Error {}

function fail(message: string): never {
  throw new PublishError(message)
}

const warnings: string[] = []
function warn(message: string) {
  warnings.push(message)
}

function rel(p: string) {
  return path.relative(VAULT, p) || p
}

function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function hasCommand(cmd: string) {
  return spawnSync(cmd, ["-version"], { stdio: "ignore" }).error === undefined
}

// --- frontmatter & dates --------------------------------------------------

const FRONTMATTER_RE = /^---\n([\s\S]*?)\n?---[ \t]*(?:\n|$)/

function splitFrontmatter(text: string, file: string) {
  if (!text.startsWith("---\n"))
    return { data: {} as Record<string, unknown>, body: text }
  const m = FRONTMATTER_RE.exec(text)
  if (!m) fail(`${rel(file)}: frontmatter starts with --- but never closes`)
  let data: unknown
  try {
    data = YAML.parse(m[1]) ?? {}
  } catch (e) {
    fail(`${rel(file)}: frontmatter isn't valid YAML (${(e as Error).message})`)
  }
  if (typeof data !== "object" || Array.isArray(data)) {
    fail(`${rel(file)}: frontmatter must be key: value pairs`)
  }
  const body = text.slice(m[0].length)
  return { data: data as Record<string, unknown>, body }
}

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
]

/** Sid's note template starts with: "Sunday | 29 November 2026 | 10:41 AM" */
const HEADER_RE =
  /^\s*[A-Za-z]+\s*\|\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s*\|\s*(\d{1,2}):(\d{2})\s*([AP]M)\s*$/i

function dateFromHeader(body: string): { date: string; body: string } | null {
  const lines = body.split("\n")
  const i = lines.findIndex((l) => l.trim() !== "")
  if (i === -1) return null
  const m = HEADER_RE.exec(lines[i])
  if (!m) return null
  const [, day, monthName, year, hh, mm, ampm] = m
  const month = MONTHS.indexOf(monthName.toLowerCase())
  if (month === -1) return null
  let hour = Number(hh) % 12
  if (ampm.toUpperCase() === "PM") hour += 12
  const pad = (n: number | string) => String(n).padStart(2, "0")
  const date = `${year}-${pad(month + 1)}-${pad(day)}T${pad(hour)}:${mm}:00`
  lines.splice(i, 1)
  return { date, body: lines.join("\n").replace(/^\n+/, "") }
}

function normaliseDate(value: unknown, file: string): string {
  const d = value instanceof Date ? value : new Date(String(value))
  if (Number.isNaN(d.getTime()))
    fail(`${rel(file)}: date "${String(value)}" isn't a date. Use YYYY-MM-DD.`)
  return value instanceof Date ? value.toISOString() : String(value)
}

// --- vault file lookup ----------------------------------------------------

async function attachmentDir(): Promise<string | null> {
  try {
    const app = JSON.parse(
      await fs.readFile(path.join(VAULT, ".obsidian", "app.json"), "utf8")
    )
    const p = app.attachmentFolderPath
    if (typeof p === "string" && p !== "/" && !p.startsWith("./"))
      return path.join(VAULT, p)
  } catch {
    // no Obsidian config: fall back to searching
  }
  return null
}

let vaultIndex: Promise<Map<string, string[]>> | null = null

/** Every file in the vault by lowercase basename, built once on demand. */
function vaultFiles() {
  vaultIndex ??= (async () => {
    const index = new Map<string, string[]>()
    const walk = async (dir: string) => {
      for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
        if (entry.name.startsWith(".")) continue
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) await walk(full)
        else {
          const key = entry.name.toLowerCase()
          index.set(key, [...(index.get(key) ?? []), full])
        }
      }
    }
    await walk(VAULT)
    return index
  })()
  return vaultIndex
}

/** Resolve an embed target the way Obsidian roughly does. */
async function resolveImage(
  target: string,
  noteFile: string,
  attachDir: string | null
) {
  const noteDir = path.dirname(noteFile)
  const candidates = [
    path.join(noteDir, target),
    path.join(VAULT, target),
    ...(attachDir
      ? [
          path.join(attachDir, target),
          path.join(attachDir, path.basename(target)),
        ]
      : []),
    path.join(noteDir, "assets", target),
  ]
  for (const c of candidates) if (existsSync(c)) return c
  const matches =
    (await vaultFiles()).get(path.basename(target).toLowerCase()) ?? []
  if (matches.length === 1) return matches[0]
  if (matches.length > 1) {
    fail(
      `${rel(noteFile)}: "${target}" matches several files (${matches.map(rel).join(", ")}). Use a fuller path.`
    )
  }
  return null
}

// --- images ---------------------------------------------------------------

/** Write a metadata-free, size-capped copy. Throws if anything is left. */
function prepareImage(src: string, dest: string, noteFile: string) {
  try {
    execFileSync(
      "magick",
      [
        `${src}[0]`,
        "-auto-orient",
        "-strip",
        "-resize",
        `${MAX_IMAGE_SIDE}x${MAX_IMAGE_SIDE}>`,
        "-quality",
        "85",
        "+set",
        "date:create",
        "+set",
        "date:modify",
        "-define",
        "png:exclude-chunks=date,time",
        dest,
      ],
      { stdio: ["ignore", "ignore", "pipe"] }
    )
  } catch (e) {
    fail(
      `${rel(noteFile)}: couldn't process image ${rel(src)}: ${String((e as { stderr?: Buffer }).stderr ?? e).trim()}`
    )
  }
  let leftover: string
  try {
    leftover = execFileSync(
      "exiftool",
      ["-s", "-G", "-GPS:all", "-EXIF:all", "-XMP:all", "-IPTC:all", dest],
      {
        encoding: "utf8",
      }
    ).trim()
  } catch (e) {
    fail(
      `${rel(noteFile)}: couldn't verify metadata was removed from ${rel(src)}: ${(e as Error).message}`
    )
  }
  if (leftover) {
    fail(
      `${rel(noteFile)}: metadata still present after stripping ${rel(src)}. Not publishing.\n${leftover}`
    )
  }
}

// --- notes ----------------------------------------------------------------

interface Prepared {
  section: string
  slug: string
  title: string
  source: string
}

const EMBED_WIKI = /!\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/g
const EMBED_MD = /!\[([^\]]*)\]\(\s*<?([^)>]+?)>?\s*\)/g
const WIKILINK = /(?<!!)\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/g

async function prepareNote(
  section: string,
  file: string,
  outDir: string,
  attachDir: string | null
): Promise<Prepared | null> {
  const raw = (await fs.readFile(file, "utf8")).replace(/\r\n?/g, "\n")
  const { data, body: rawBody } = splitFrontmatter(raw, file)
  let body = rawBody

  if (data.draft === true) return null

  const title =
    typeof data.title === "string" && data.title.trim()
      ? data.title.trim()
      : path.basename(file, ".md")

  let date: string
  if (data.date != null && data.date !== "") {
    date = normaliseDate(data.date, file)
  } else {
    const fromHeader = dateFromHeader(body)
    if (!fromHeader) {
      fail(
        `${rel(file)}: no date. Add "date: YYYY-MM-DD" to the note's properties, or start it with your date header line.`
      )
    }
    date = fromHeader.date
    body = fromHeader.body
  }

  const slug = slugify(
    typeof data.slug === "string" ? data.slug : path.basename(file, ".md")
  )
  if (!slug)
    fail(
      `${rel(file)}: can't make a URL slug from this name. Set "slug:" in its properties.`
    )

  // Obsidian comments (%% ... %%) are private notes-to-self: never publish them.
  body = body.replace(/%%[\s\S]*?%%/g, "").replace(/\n{3,}/g, "\n\n")

  const dir = path.join(outDir, slug)
  await fs.mkdir(dir, { recursive: true })

  // Same source image embedded twice -> one copy.
  const done = new Map<string, string>()
  const used = new Set<string>()

  const embed = async (target: string, alt: string): Promise<string> => {
    target = target.trim()
    try {
      target = decodeURIComponent(target)
    } catch {
      // not URL-encoded; use as written
    }
    if (/^[a-z]+:\/\//i.test(target)) return `![${alt}](${target})`
    const ext = path.extname(target).toLowerCase()
    if (!IMAGE_EXTS.has(ext)) {
      fail(
        `${rel(file)}: can't publish embed "${target}". Only images (${[...IMAGE_EXTS].join(" ")}) can be embedded.`
      )
    }
    const src = await resolveImage(target, file, attachDir)
    if (!src) fail(`${rel(file)}: image "${target}" not found in the vault.`)
    let name = done.get(src)
    if (!name) {
      const outExt = ext === ".png" ? ".png" : ".jpg"
      const base = slugify(path.basename(target, ext)) || "image"
      name = `${base}${outExt}`
      for (let n = 2; used.has(name); n++) name = `${base}-${n}${outExt}`
      used.add(name)
      prepareImage(src, path.join(dir, name), file)
      done.set(src, name)
    }
    return `![${alt.replace(/[[\]]/g, "")}](./${name})`
  }

  // Find every embed in the original text first, then replace them one by one.
  const embeds: { from: string; target: string; alt: string }[] = []
  for (const m of body.matchAll(EMBED_WIKI)) {
    const option = m[2]?.trim() ?? ""
    const alt = /^\d+(x\d+)?$/.test(option) ? "" : option // "|300" is a width, not alt text
    embeds.push({ from: m[0], target: m[1], alt })
  }
  for (const m of body.matchAll(EMBED_MD)) {
    embeds.push({ from: m[0], target: m[2], alt: m[1] })
  }
  for (const e of embeds) {
    const to = await embed(e.target, e.alt)
    body = body.replace(e.from, () => to)
  }

  // Links to other notes don't exist on the site (yet): keep the words.
  body = body.replace(WIKILINK, (_, target: string, alias?: string) => {
    warn(`${rel(file)}: link [[${target}]] published as plain text`)
    return (alias ?? target).trim()
  })

  if (embeds.length === 0 && !body.trim()) warn(`${rel(file)}: note is empty`)

  const front: Record<string, unknown> = { title, date }
  for (const key of PUBLIC_KEYS) {
    if (key === "title" || key === "date") continue
    const v = data[key]
    if (v == null || v === "") continue
    if (key === "tags")
      front.tags = (Array.isArray(v) ? v : String(v).split(/[\s,]+/))
        .map(String)
        .filter(Boolean)
    else front[key] = String(v)
  }

  await fs.writeFile(
    path.join(dir, "index.md"),
    `---\n${YAML.stringify(front)}---\n\n${body.trim()}\n`
  )
  return { section, slug, title, source: file }
}

// --- diffing --------------------------------------------------------------

async function listDirs(dir: string) {
  try {
    return (await fs.readdir(dir, { withFileTypes: true }))
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
  } catch {
    return []
  }
}

async function sameDir(a: string, b: string) {
  const [fa, fb] = await Promise.all([
    fs.readdir(a),
    fs.readdir(b).catch(() => null),
  ])
  if (!fb || fa.length !== fb.length) return false
  for (const f of fa) {
    if (!fb.includes(f)) return false
    const [x, y] = await Promise.all([
      fs.readFile(path.join(a, f)),
      fs.readFile(path.join(b, f)),
    ])
    if (!x.equals(y)) return false
  }
  return true
}

function run(cmd: string, cmdArgs: string[]) {
  const r = spawnSync(cmd, cmdArgs, { cwd: ROOT, stdio: "inherit" })
  if (r.status !== 0) fail(`"${cmd} ${cmdArgs.join(" ")}" failed`)
}

function gitOut(gitArgs: string[]) {
  return execFileSync("git", gitArgs, { cwd: ROOT, encoding: "utf8" }).trim()
}

/** Put src/content back exactly as it is in the last commit. */
function revertContent() {
  const opts = { cwd: ROOT, stdio: "ignore" as const }
  spawnSync(
    "git",
    ["restore", "--source=HEAD", "--staged", "--worktree", "--", "src/content"],
    opts
  )
  spawnSync("git", ["clean", "-fdq", "--", "src/content"], opts)
}

// --- desktop UI (for the keyboard shortcut) -------------------------------

function notify(message: string) {
  console.log(message)
  if (UI)
    spawnSync("notify-send", ["--app-name=Site", "Site", message], {
      stdio: "ignore",
    })
}

function errorDialog(message: string) {
  spawnSync(
    "zenity",
    [
      "--error",
      "--no-markup",
      "--width=480",
      "--title=Publish failed",
      `--text=${message}`,
    ],
    {
      stdio: "ignore",
    }
  )
}

/** Ask Publish/Cancel without blocking, so the preview server keeps serving. */
function confirmDialog(text: string): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn(
      "zenity",
      [
        "--question",
        "--no-markup",
        "--width=480",
        "--title=Publish site?",
        "--ok-label=Publish",
        "--cancel-label=Cancel",
        `--text=${text}`,
      ],
      { stdio: "ignore" }
    )
    child.on("exit", (code) => resolve(code === 0))
    child.on("error", () => resolve(false))
  })
}

function isAlive(pid: number) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

let ownsLock = false
async function takeLock() {
  try {
    await fs.writeFile(LOCK_FILE, String(process.pid), { flag: "wx" })
  } catch {
    const pid = Number(await fs.readFile(LOCK_FILE, "utf8").catch(() => ""))
    if (pid && isAlive(pid))
      fail(
        "A publish is already running. Its dialog may be open behind another window."
      )
    await fs.writeFile(LOCK_FILE, String(process.pid))
  }
  ownsLock = true
}

async function siteConfig() {
  const mod = await import(
    pathToFileURL(path.join(ROOT, "astro.config.mjs")).href
  )
  const cfg = mod.default as { site?: string; base?: string }
  const base = `/${(cfg.base ?? "").replace(/^\/|\/$/g, "")}/`.replace(
    "//",
    "/"
  )
  return { site: (cfg.site ?? "").replace(/\/$/, ""), base }
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
}

/** Serve the freshly built dist/ on a random local port, like the live site. */
async function servePreview(base: string) {
  const dist = path.join(ROOT, "dist")
  const server = http.createServer(async (req, res) => {
    const pathname = decodeURIComponent(
      new URL(req.url ?? "/", "http://localhost").pathname
    )
    if (!pathname.startsWith(base)) {
      res.writeHead(302, { Location: base }).end()
      return
    }
    let file = path.join(dist, pathname.slice(base.length))
    if (!file.startsWith(dist)) {
      res.writeHead(404).end("not found")
      return
    }
    if ((await fs.stat(file).catch(() => null))?.isDirectory())
      file = path.join(file, "index.html")
    try {
      const data = await fs.readFile(file)
      res
        .writeHead(200, {
          "content-type":
            TYPES[path.extname(file)] ?? "application/octet-stream",
        })
        .end(data)
    } catch {
      res.writeHead(404).end("not found")
    }
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const { port } = server.address() as AddressInfo
  return { origin: `http://127.0.0.1:${port}`, close: () => server.close() }
}

function openInBrowser(url: string) {
  spawn("xdg-open", [url], { stdio: "ignore", detached: true }).unref()
}

// --- main -----------------------------------------------------------------

type Phase = "preparing" | "written" | "committed"
let phase: Phase = "preparing"

async function main() {
  for (const a of args) {
    if (!OPTIONS.includes(a))
      fail(`Unknown option ${a}. Options: ${OPTIONS.join(", ")}`)
  }
  if (UI) {
    process.env.GIT_TERMINAL_PROMPT = "0" // never hang waiting for a password with no terminal
    await takeLock()
    notify("Publishing: checking your notes…")
  }
  for (const cmd of ["magick", "exiftool"]) {
    if (!hasCommand(cmd))
      fail(`"${cmd}" is not installed. It's needed to strip photo metadata.`)
  }
  if (!existsSync(SITE_DIR)) {
    fail(
      `No publish folder at ${SITE_DIR}. Create it with a subfolder per section (e.g. site/blog/).`
    )
  }
  const willCommit = !DRY_RUN && !NO_PUSH
  if (willCommit) {
    const branch = gitOut(["branch", "--show-current"])
    if (branch !== "main")
      fail(
        `You're on branch "${branch}", not main. Switch to main and try again.`
      )
  }

  const attachDir = await attachmentDir()
  await fs.rm(STAGING_DIR, { recursive: true, force: true })

  const prepared: Prepared[] = []
  const skippedDrafts: string[] = []

  for (const [folder, collection] of Object.entries(SECTIONS)) {
    const srcDir = path.join(SITE_DIR, folder)
    if (!existsSync(srcDir)) continue
    const outDir = path.join(STAGING_DIR, collection)
    const seen = new Map<string, string>()
    const notes = (await fs.readdir(srcDir))
      .filter((f) => f.endsWith(".md"))
      .sort()
    for (const name of notes) {
      const file = path.join(srcDir, name)
      const p = await prepareNote(collection, file, outDir, attachDir)
      if (!p) {
        skippedDrafts.push(rel(file))
        continue
      }
      const clash = seen.get(p.slug)
      if (clash)
        fail(
          `${rel(file)} and ${rel(clash)} both become /${collection}/${p.slug}/. Rename one or set "slug:".`
        )
      seen.set(p.slug, file)
      prepared.push(p)
    }
  }

  for (const folder of await listDirs(SITE_DIR)) {
    if (!(folder in SECTIONS))
      warn(`site/${folder}/ isn't a section yet, so it was ignored`)
  }

  // Work out what changes.
  const added: Prepared[] = []
  const updated: Prepared[] = []
  const removed: string[] = []
  for (const collection of Object.values(SECTIONS)) {
    const want = new Set(
      prepared.filter((p) => p.section === collection).map((p) => p.slug)
    )
    const existing = await listDirs(path.join(CONTENT_DIR, collection))
    for (const slug of existing)
      if (!want.has(slug)) removed.push(`${collection}/${slug}`)
    if (want.size === 0 && existing.length > 0 && !ALLOW_EMPTY) {
      fail(
        `This would remove every ${collection} post (${existing.length}). If that's really what you want, run "npm run publish -- --allow-empty" in a terminal.`
      )
    }
  }
  for (const p of prepared) {
    const staged = path.join(STAGING_DIR, p.section, p.slug)
    const live = path.join(CONTENT_DIR, p.section, p.slug)
    if (!existsSync(live)) added.push(p)
    else if (!(await sameDir(staged, live))) updated.push(p)
  }

  const lines = [
    ...added.map((p) => `+ new      ${p.section}: ${p.title}`),
    ...updated.map((p) => `~ changed  ${p.section}: ${p.title}`),
    ...removed.map((r) => `- removed  ${r}`),
  ]
  console.log(`Vault: ${VAULT}`)
  for (const l of lines) console.log(`  ${l}`)
  for (const d of skippedDrafts) console.log(`  · ${d} (draft, skipped)`)
  for (const w of warnings) console.log(`  ! ${w}`)

  // Content written by an earlier --no-push run but never committed still needs publishing.
  const uncommitted =
    willCommit && gitOut(["status", "--porcelain", "--", "src/content"]) !== ""
  if (lines.length === 0 && !uncommitted) {
    await fs.rm(STAGING_DIR, { recursive: true, force: true })
    notify("Nothing to publish: the site already matches your notes.")
    return
  }
  if (lines.length === 0)
    lines.push("(content from an earlier run that was never committed)")
  if (DRY_RUN) {
    await fs.rm(STAGING_DIR, { recursive: true, force: true })
    console.log("Dry run: nothing written.")
    return
  }

  // Everything prepared fine: swap staged posts into src/content.
  phase = "written"
  for (const r of removed)
    await fs.rm(path.join(CONTENT_DIR, r), { recursive: true, force: true })
  for (const p of [...added, ...updated]) {
    const live = path.join(CONTENT_DIR, p.section, p.slug)
    await fs.mkdir(path.dirname(live), { recursive: true })
    await fs.rm(live, { recursive: true, force: true })
    await fs.rename(path.join(STAGING_DIR, p.section, p.slug), live)
  }
  await fs.rm(STAGING_DIR, { recursive: true, force: true })
  console.log("Wrote src/content.")

  if (NO_PUSH) {
    console.log(
      "--no-push: not building, committing or pushing. Preview with `npm run dev`."
    )
    return
  }

  console.log("Building to check the site still works...")
  run("npm", ["run", "build", "--silent"])

  const { site, base } = await siteConfig()
  const first = [...added, ...updated][0]
  const pagePath = first
    ? `${base}${first.section}/${first.slug}/`
    : `${base}blog/`

  if (UI) {
    const preview = await servePreview(base)
    openInBrowser(preview.origin + pagePath)
    const ok = await confirmDialog(
      `${lines.join("\n")}\n\n` +
        (warnings.length
          ? `Warnings:\n${warnings.map((w) => `! ${w}`).join("\n")}\n\n`
          : "") +
        `Preview opened in your browser:\n${preview.origin}${pagePath}\n\nPublish this to the live site?`
    )
    preview.close()
    if (!ok) {
      revertContent()
      phase = "preparing"
      notify("Cancelled. Nothing was published.")
      return
    }
  }

  const titles = [...added, ...updated].map((p) => p.title)
  const summary =
    [
      titles.length ? titles.join(", ") : null,
      removed.length ? `removed ${removed.join(", ")}` : null,
    ]
      .filter(Boolean)
      .join("; ") || "update content"

  // Only ever commit src/content: never DESIGN.md or anything else staged.
  run("git", ["add", "--all", "--", "src/content"])
  run("git", [
    "commit",
    "--only",
    "-m",
    `publish: ${summary}`,
    "--",
    "src/content",
  ])
  phase = "committed"
  run("git", ["push"])
  notify(`Published. Live in a minute or two: ${site}${pagePath}`)
}

main()
  .catch(async (e) => {
    await fs.rm(STAGING_DIR, { recursive: true, force: true }).catch(() => {})
    const reason = e instanceof PublishError ? e.message : String(e?.stack ?? e)
    let outcome: string
    if (phase === "committed") {
      outcome =
        'Your post is committed but the push failed. Check your connection, then run "git push" in the repo.'
    } else if (phase === "written" && UI) {
      revertContent()
      outcome = "Nothing was published, and src/content was put back as it was."
    } else if (phase === "written") {
      outcome =
        "src/content WAS updated but not committed. Fix the problem and run publish again."
    } else {
      outcome = "Nothing in src/content was changed."
    }
    console.error(`\npublish failed: ${reason}\n${outcome}`)
    if (UI) errorDialog(`${reason}\n\n${outcome}`)
    process.exitCode = 1
  })
  .finally(async () => {
    if (ownsLock) await fs.rm(LOCK_FILE, { force: true })
  })
