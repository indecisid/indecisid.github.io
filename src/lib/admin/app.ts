// The admin portal at /admin/: sign in with a GitHub token, then write, upload,
// preview, publish and delete posts. Each save is one commit; the deploy
// workflow builds and publishes it. Runs only in the browser. Markup lives in
// src/pages/admin/index.astro.
//
// Every post starts as a draft: Save draft -> Preview -> Publish.
// Drafts are built to /preview/<slug>/ (src/pages/preview/), so a preview looks
// exactly like the published post.

import { links, url } from "../site.ts"
import { slugify } from "../slug.ts"
import {
  cleanImageName,
  convertNote,
  embeddedImages,
  IMAGE_RE,
  linkImages,
  parsePost,
  parseTags,
  serializePost,
  stripComments,
  today,
  validateFront,
  type PostFront,
} from "./convert.ts"
import { Repo, type Change, type RepoFile } from "./github.ts"
import { cleanImage } from "./images.ts"

/** The section the portal edits. More sections: make this a choice in the UI. */
const SECTION = "blog"
const PREFIX = `src/content/${SECTION}/`
const TOKEN_KEY = "site-admin-token"
/** How long to wait for a deploy before giving up (it usually takes 1-2 minutes). */
const DEPLOY_TIMEOUT_MS = 8 * 60 * 1000

interface Post {
  slug: string
  front: PostFront
  body: string
  files: RepoFile[]
}

interface PendingImage {
  name: string
  bytes: Uint8Array
  preview: string
}

interface Draft {
  /** Slug as it is in the repo; null for a post that hasn't been saved yet. */
  original: string | null
  /** Is the saved version live on the site? */
  published: boolean
  files: RepoFile[]
  pending: Map<string, PendingImage>
  /** Uploaded file name -> clean name, so re-adding the same photo doesn't duplicate it. */
  uploadedNames: Map<string, string>
  removed: Set<string>
  dirty: boolean
  /** Commit whose preview has been opened; Publish nudges if it's not the latest save. */
  previewed: string | null
  /** Commit of the last save from this editor. */
  saved: string | null
}

// --- DOM helpers ----------------------------------------------------------------

const $ = <T extends HTMLElement>(id: string) => {
  const el = document.getElementById(id)
  if (!el) throw new Error(`#${id} missing from the page`)
  return el as T
}

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { class?: string } = {},
  ...children: (Node | string | null | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  const { class: cls, ...rest } = props
  if (cls) el.className = cls
  Object.assign(el, rest)
  for (const c of children) if (c) el.append(c)
  return el
}

const screens = ["signin", "list", "editor"] as const
function show(screen: (typeof screens)[number]) {
  for (const s of screens) $(s).hidden = s !== screen
  $("signout").hidden = screen === "signin"
  window.scrollTo(0, 0)
}

function say(
  message: string,
  kind: "info" | "error" | "ok" = "info",
  link?: { href: string; text: string }
) {
  const box = $("status")
  box.className = `status ${kind}`
  box.replaceChildren(
    message,
    link
      ? h(
          "a",
          { href: link.href, target: "_blank", rel: "noopener" },
          link.text
        )
      : ""
  )
  box.hidden = false
  if (kind === "error") box.scrollIntoView({ block: "nearest" })
}
function clearSay() {
  $("status").hidden = true
}

async function busy<T>(
  button: HTMLButtonElement | null,
  work: () => Promise<T>
): Promise<T | undefined> {
  const label = button?.textContent
  if (button) {
    button.disabled = true
    button.textContent = "Working…"
  }
  try {
    return await work()
  } catch (e) {
    say((e as Error).message, "error")
    return undefined
  } finally {
    if (button) {
      button.disabled = false
      button.textContent = label ?? ""
    }
  }
}

const baseName = (p: string) => (p.split("/").pop() ?? p).toLowerCase()

// --- state --------------------------------------------------------------------------

const [owner, repoName] = links.repo.split("/")
let repo: Repo | null = null
let head = ""
let posts: Post[] = []
let draft: Draft | null = null
/** Bumped to cancel a deploy wait when the user moves on. */
let waitGeneration = 0

const livePath = (slug: string) => url(`${SECTION}/${slug}/`)
const previewPath = (slug: string) => url(`preview/${slug}/`)

// --- sign in ------------------------------------------------------------------------

async function signIn(token: string, remember: boolean) {
  const r = new Repo({ owner, repo: repoName, branch: "main", token })
  if (!(await r.canPush()))
    throw new Error(
      "This token can read the repository but not change it. Give it Contents: read and write."
    )
  repo = r
  sessionStorage.setItem(TOKEN_KEY, token)
  if (remember) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
  await loadPosts()
  show("list")
}

function signOut() {
  if (draft?.dirty && !confirm("Discard your unsaved changes?")) return
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
  repo = null
  draft = null
  waitGeneration++
  clearSay()
  $<HTMLInputElement>("token").value = ""
  show("signin")
}

// --- list ---------------------------------------------------------------------------

async function loadPosts(commit?: string) {
  if (!repo) return
  const listed = await repo.listFiles(PREFIX, commit)
  head = listed.commit
  const bySlug = new Map<string, RepoFile[]>()
  for (const f of listed.files) {
    const rest = f.path.slice(PREFIX.length)
    if (!rest.includes("/")) continue // e.g. .gitkeep
    const slug = rest.split("/")[0]
    bySlug.set(slug, [...(bySlug.get(slug) ?? []), f])
  }
  const loaded = await Promise.all(
    [...bySlug].map(async ([slug, files]) => {
      const index = files.find((f) => f.path === `${PREFIX}${slug}/index.md`)
      if (!index) return null
      const { front, body } = parsePost(await repo!.readText(index.sha))
      return { slug, front, body, files }
    })
  )
  posts = loaded
    .filter((p): p is Post => p !== null)
    .sort(
      (a, b) =>
        new Date(b.front.date).getTime() - new Date(a.front.date).getTime()
    )
  renderList()
}

function renderList() {
  const list = $("posts")
  if (!posts.length) {
    list.replaceChildren(h("p", { class: "muted" }, "No posts yet."))
    return
  }
  const link = (href: string, text: string) =>
    h("a", { href, target: "_blank", rel: "noopener", class: "muted" }, text)
  list.replaceChildren(
    ...posts.map((p) =>
      h(
        "li",
        {},
        h("span", { class: "date" }, p.front.date.slice(0, 10)),
        h(
          "button",
          { type: "button", class: "link", onclick: () => openEditor(p) },
          p.front.title
        ),
        h(
          "span",
          { class: "links" },
          p.front.draft
            ? h("span", { class: "badge" }, "draft")
            : h("span", { class: "badge live" }, "live"),
          p.front.draft
            ? link(previewPath(p.slug), "preview")
            : link(livePath(p.slug), "view")
        )
      )
    )
  )
}

// --- editor ---------------------------------------------------------------------------

const field = <T extends HTMLInputElement | HTMLTextAreaElement>(id: string) =>
  $<T>(id)

function openEditor(
  post: Post | null,
  prefill?: { slug: string; front: PostFront; body: string }
) {
  clearSay()
  waitGeneration++
  draft = {
    original: post?.slug ?? null,
    published: post ? post.front.draft !== true : false,
    files: post?.files ?? [],
    pending: new Map(),
    uploadedNames: new Map(),
    removed: new Set(),
    dirty: false,
    previewed: null,
    saved: null,
  }
  const front = prefill?.front ??
    post?.front ?? { title: "", date: today(), draft: true }
  field("title").value = front.title
  field("date").value = front.date
  field("description").value = front.description ?? ""
  field("tags").value = (front.tags ?? []).join(", ")
  field("slug").value = prefill?.slug ?? post?.slug ?? ""
  delete field("slug").dataset.touched
  field("body").value = prefill?.body ?? post?.body ?? ""
  $("editor-heading").textContent = post ? post.front.title : "New post"
  renderState()
  renderImages()
  show("editor")
}

/** Buttons and the state line follow whether the post is a draft or live. */
function renderState() {
  if (!draft) return
  const d = draft
  const live = d.published
  $("save").textContent = live ? "Save" : "Save draft"
  $("preview").hidden = live
  $("publish").hidden = live
  $("unpublish").hidden = !live
  $("delete").hidden = !d.original
  const view = $<HTMLAnchorElement>("view-live")
  view.hidden = !d.original
  if (d.original) {
    view.href = live ? livePath(d.original) : previewPath(d.original)
    view.textContent = live ? "view on site" : "last preview"
  }
  $("post-state").replaceChildren(
    live
      ? h("span", { class: "badge live" }, "live")
      : h("span", { class: "badge" }, "draft"),
    live
      ? "Saving updates the live post."
      : d.original
        ? "Not on the site. Preview it, then publish."
        : "New post. Save a draft, preview it, then publish."
  )
}

/** File names in the post's folder after saving, excluding index.md. */
function imageNames(): string[] {
  if (!draft) return []
  const prefix = `${PREFIX}${draft.original}/`
  const existing = draft.files
    .map((f) => f.path.slice(prefix.length))
    .filter((n) => n !== "index.md" && !draft!.removed.has(n))
  return [...existing, ...draft.pending.keys()]
}

/** Images the text embeds that aren't attached. */
function missingImages(): string[] {
  const have = new Set(imageNames())
  return embeddedImages(field("body").value).filter((n) => !have.has(n))
}

function renderMissing() {
  const missing = missingImages()
  $("missing").hidden = missing.length === 0
  $("missing-text").textContent = missing.length
    ? `The text embeds ${missing.length === 1 ? "an image" : "images"} that ${missing.length === 1 ? "isn't" : "aren't"} attached: ${missing.join(", ")}.`
    : ""
}

function renderImages() {
  if (!draft) return
  const d = draft
  const prefix = `${PREFIX}${d.original}/`
  const rows: HTMLElement[] = []
  for (const f of d.files) {
    const name = f.path.slice(prefix.length)
    if (name === "index.md" || d.removed.has(name)) continue
    rows.push(
      imageRow(name, null, () => {
        d.removed.add(name)
        d.dirty = true
        renderImages()
      })
    )
  }
  for (const [name, img] of d.pending) {
    rows.push(
      imageRow(name, img.preview, () => {
        URL.revokeObjectURL(img.preview)
        d.pending.delete(name)
        for (const [orig, clean] of d.uploadedNames)
          if (clean === name) d.uploadedNames.delete(orig)
        d.dirty = true
        renderImages()
      })
    )
  }
  $("images").replaceChildren(
    ...(rows.length ? rows : [h("li", { class: "muted" }, "No images.")])
  )
  renderMissing()
}

function imageRow(name: string, preview: string | null, remove: () => void) {
  const embed = `![[${name}]]`
  return h(
    "li",
    {},
    preview
      ? h("img", { src: preview, alt: "" })
      : h("span", { class: "thumb" }),
    h("code", {}, name),
    h(
      "button",
      { type: "button", onclick: () => insertAtCursor(embed) },
      "Insert"
    ),
    h("button", { type: "button", class: "danger", onclick: remove }, "Remove")
  )
}

function insertAtCursor(text: string) {
  const body = field<HTMLTextAreaElement>("body")
  const at = body.selectionStart ?? body.value.length
  body.setRangeText(`\n${text}\n`, at, body.selectionEnd ?? at, "end")
  body.focus()
  if (draft) draft.dirty = true
  renderMissing()
}

/**
 * Clean and attach photos to the open post, pointing matching embeds at them.
 * Returns a message per photo that couldn't be added.
 */
async function addImages(files: File[]): Promise<string[]> {
  if (!draft) return []
  const d = draft
  const errors: string[] = []
  const taken = new Set(imageNames())
  const named: string[] = []
  for (const file of files) {
    if (!IMAGE_RE.test(file.name) || /\.gif$/i.test(file.name)) {
      errors.push(`${file.name}: only JPEG, PNG, WebP, AVIF or HEIC photos.`)
      continue
    }
    const name =
      d.uploadedNames.get(file.name) ?? cleanImageName(file.name, taken)
    try {
      const cleaned = await cleanImage(file, name.endsWith(".png"))
      const old = d.pending.get(name)
      if (old) URL.revokeObjectURL(old.preview)
      d.pending.set(name, {
        name,
        bytes: cleaned.bytes,
        preview: URL.createObjectURL(new Blob([cleaned.bytes as BlobPart])),
      })
      d.uploadedNames.set(file.name, name)
      named.push(file.name)
    } catch (e) {
      errors.push(`${file.name}: ${(e as Error).message}`)
    }
  }
  const body = field<HTMLTextAreaElement>("body")
  body.value = linkImages(
    body.value,
    named,
    new Set(imageNames()),
    new Map(d.uploadedNames)
  ).body
  if (files.length) d.dirty = true
  renderImages()
  return errors
}

/**
 * From a pile of files (a whole vault, say), the ones whose names match `wanted`.
 * Several files with one name: the first wins, and it's reported.
 */
function pickByName(
  wanted: string[],
  pool: { file: File; path: string }[]
): { found: File[]; notes: string[] } {
  const found: File[] = []
  const notes: string[] = []
  for (const name of wanted) {
    const matches = pool.filter((p) => baseName(p.path) === baseName(name))
    if (!matches.length) continue
    found.push(matches[0].file)
    if (matches.length > 1)
      notes.push(
        `Several files are called ${baseName(name)}; used ${matches[0].path}.`
      )
  }
  return { found, notes }
}

/** The user picked a folder: attach the missing images found in it. */
async function findInFolder(files: File[]) {
  const missing = missingImages()
  if (!missing.length) return
  const pool = files
    .filter((f) => IMAGE_RE.test(f.name))
    .map((f) => ({ file: f, path: f.webkitRelativePath || f.name }))
    .filter((p) => !p.path.split("/").some((part) => part.startsWith(".")))
  const { found, notes } = pickByName(missing, pool)
  const errors = await addImages(found)
  const still = missingImages()
  const lines = [...notes, ...errors]
  if (still.length)
    lines.unshift(`Still missing, not in that folder: ${still.join(", ")}.`)
  else
    lines.unshift(`Found and attached ${found.map((f) => f.name).join(", ")}.`)
  say(lines.join("\n"), still.length || errors.length ? "error" : "ok")
}

function readForm(): { front: PostFront; slug: string; body: string } {
  const front: PostFront = {
    title: field("title").value.trim(),
    date: field("date").value.trim(),
  }
  const description = field("description").value.trim()
  if (description) front.description = description
  const tags = parseTags(field("tags").value)
  if (tags.length) front.tags = tags
  const slug = field("slug").value.trim() || slugify(front.title)
  return { front, slug, body: stripComments(field("body").value) }
}

type SaveAs = "draft" | "live"

/** Commit the editor's contents as a draft or as a live post. Returns the commit, or null if invalid. */
async function save(as: SaveAs): Promise<string | null> {
  if (!repo || !draft) return null
  const d = draft
  const { front, slug, body } = readForm()
  if (as === "draft") front.draft = true
  const errors = validateFront(front)
  if (!slug || slugify(slug) !== slug)
    errors.push(
      `"${slug}" can't be a URL. Use lowercase letters, numbers and dashes.`
    )
  if (slug !== d.original && posts.some((p) => p.slug === slug))
    errors.push(
      `There's already a post at /${SECTION}/${slug}/. Choose another URL.`
    )
  const missing = missingImages()
  if (missing.length)
    errors.push(
      `The text embeds images that aren't attached: ${missing.join(", ")}. Attach them under Images.`
    )
  if (errors.length) {
    say(errors.join("\n"), "error")
    return null
  }

  const dir = `${PREFIX}${slug}/`
  const changes: Change[] = [
    { path: `${dir}index.md`, content: serializePost(front, body) },
  ]
  for (const img of d.pending.values())
    changes.push({ path: `${dir}${img.name}`, content: img.bytes })
  if (d.original) {
    const oldDir = `${PREFIX}${d.original}/`
    for (const f of d.files) {
      const name = f.path.slice(oldDir.length)
      const keep = name !== "index.md" && !d.removed.has(name)
      if (slug !== d.original) {
        // Renamed: move kept files to the new folder (no re-upload), clear the old one.
        if (keep && !d.pending.has(name))
          changes.push({ path: `${dir}${name}`, sha: f.sha })
        changes.push({ path: f.path, delete: true })
      } else if (!keep && name !== "index.md" && !d.pending.has(name)) {
        changes.push({ path: f.path, delete: true })
      }
    }
  }

  const verb =
    as === "live"
      ? d.published
        ? "update"
        : "publish"
      : d.published
        ? "unpublish"
        : d.original
          ? "update draft"
          : "add draft"
  const sha = await repo.commit(`post: ${verb} "${front.title}"`, changes, head)
  for (const img of d.pending.values()) URL.revokeObjectURL(img.preview)
  await loadPosts(sha)

  // Carry on editing the saved post.
  const saved = posts.find((p) => p.slug === slug)
  if (saved) {
    const previewed = d.previewed
    openEditor(saved)
    draft!.previewed = previewed
    draft!.saved = sha
  }
  return sha
}

/**
 * Wait until the deployed page at `path` was built from `sha` (or a later commit),
 * showing progress. Returns false if it timed out or the user moved on.
 */
async function waitForDeploy(
  path: string,
  sha: string,
  what: string
): Promise<boolean> {
  const generation = ++waitGeneration
  const started = Date.now()
  while (Date.now() - started < DEPLOY_TIMEOUT_MS) {
    if (generation !== waitGeneration) return false
    const seconds = Math.round((Date.now() - started) / 1000)
    say(
      `${what} Waiting for the deploy (usually 1–2 minutes)… ${seconds}s `,
      "info",
      { href: `https://github.com/${links.repo}/actions`, text: "watch it" }
    )
    try {
      const res = await fetch(`${path}?v=${Date.now()}`, { cache: "no-store" })
      if (res.ok) {
        const html = await res.text()
        const built = /<meta name="build" content="([^"]*)"/.exec(html)?.[1]
        if (built && (built === sha || (await isAncestor(sha, built))))
          return generation === waitGeneration
      }
    } catch {
      // offline for a moment: keep trying
    }
    await new Promise((r) => setTimeout(r, 5000))
  }
  if (generation === waitGeneration)
    say(
      `${what} The deploy is taking longer than usual. It may have failed: `,
      "error",
      {
        href: `https://github.com/${links.repo}/actions`,
        text: "check the deploys",
      }
    )
  return false
}

/** Was `older` already included when `newer` was built (a later save, say)? */
async function isAncestor(older: string, newer: string): Promise<boolean> {
  if (!repo || newer === "local") return false
  try {
    return await repo.isAncestor(older, newer)
  } catch {
    return false
  }
}

async function saveDraft() {
  if (!draft) return
  const wasLive = draft.published
  const sha = await save(draft.published ? "live" : "draft")
  if (!sha || !draft?.original) return
  if (wasLive) {
    const path = livePath(draft.original)
    if (await waitForDeploy(path, sha, "Saved."))
      say("Saved and live. ", "ok", { href: path, text: "Open it" })
  } else {
    say("Draft saved. Preview it when you're ready.", "ok")
  }
}

async function preview() {
  if (!draft) return
  let sha: string | null = draft.saved ?? head
  // Unsaved changes (or never saved): save a draft first, so the preview shows them.
  if (draft.dirty || !draft.original) {
    sha = await save("draft")
    if (!sha) return
  }
  const slug = draft!.original!
  const path = previewPath(slug)
  if (await waitForDeploy(path, sha, "Building the preview.")) {
    draft!.previewed = sha
    say("Preview ready. ", "ok", { href: path, text: "Open the preview" })
  }
}

async function publish() {
  if (!draft) return
  const latest = draft.saved ?? head
  const unseen = draft.dirty || !draft.original || draft.previewed !== latest
  if (
    unseen &&
    !confirm(
      draft.dirty || !draft.original
        ? "You have changes you haven't previewed. Publish anyway?"
        : "You haven't previewed this version. Publish anyway?"
    )
  )
    return
  const sha = await save("live")
  if (!sha || !draft?.original) return
  const path = livePath(draft.original)
  if (await waitForDeploy(path, sha, "Published."))
    say("Published and live. ", "ok", { href: path, text: "Open it" })
}

async function unpublish() {
  if (!draft?.original) return
  if (!confirm("Take this post off the site? It stays here as a draft.")) return
  const sha = await save("draft")
  if (sha)
    say(
      "Unpublished. It's a draft again, and gone from the site after the next deploy.",
      "ok"
    )
}

async function remove() {
  if (!repo || !draft?.original) return
  const post = posts.find((p) => p.slug === draft!.original)
  if (
    !post ||
    !confirm(
      `Delete "${post.front.title}" and its images? This can't be undone here.`
    )
  )
    return
  const changes: Change[] = post.files.map((f) => ({
    path: f.path,
    delete: true as const,
  }))
  const sha = await repo.commit(
    `post: delete "${post.front.title}"`,
    changes,
    head
  )
  draft = null
  await loadPosts(sha)
  show("list")
  say(`Deleted "${post.front.title}".`, "ok")
}

// --- upload -----------------------------------------------------------------------------

interface Dropped {
  /** Files dropped or picked directly: the note and any photos. */
  direct: File[]
  /** Images inside dropped folders: searched for the note's embeds only. */
  pool: { file: File; path: string }[]
}

/** Read a drop, walking into folders. Entries must be taken before the first await. */
async function readDrop(entries: FileSystemEntry[]): Promise<Dropped> {
  const out: Dropped = { direct: [], pool: [] }
  const file = (e: FileSystemFileEntry) =>
    new Promise<File>((resolve, reject) => e.file(resolve, reject))
  const children = async (dir: FileSystemDirectoryEntry) => {
    const reader = dir.createReader()
    const all: FileSystemEntry[] = []
    for (;;) {
      const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
        reader.readEntries(resolve, reject)
      )
      if (!batch.length) return all
      all.push(...batch)
    }
  }
  const walk = async (dir: FileSystemDirectoryEntry) => {
    for (const e of await children(dir)) {
      if (e.name.startsWith(".")) continue // .obsidian, .trash, .git
      if (e.isDirectory) await walk(e as FileSystemDirectoryEntry)
      else if (IMAGE_RE.test(e.name))
        out.pool.push({
          file: await file(e as FileSystemFileEntry),
          path: e.fullPath.replace(/^\//, ""),
        })
    }
  }
  for (const e of entries) {
    if (e.isDirectory) await walk(e as FileSystemDirectoryEntry)
    else out.direct.push(await file(e as FileSystemFileEntry))
  }
  return out
}

async function upload({ direct, pool }: Dropped) {
  clearSay()
  const notes = direct.filter((f) => /\.md$/i.test(f.name))
  if (notes.length !== 1) {
    say(
      notes.length
        ? "Upload one note at a time."
        : "Include a .md note (with its photos, or your vault folder).",
      "error"
    )
    return
  }
  const note = notes[0]
  const text = await note.text()

  // Which images does the note embed? Take them from the dropped photos first,
  // then from any dropped folder.
  const embedded = convertNote(text, note.name, []).missing
  const directImages = direct.filter((f) => f !== note)
  const directNames = new Set(directImages.map((f) => baseName(f.name)))
  const fromPool = pickByName(
    embedded.filter((n) => !directNames.has(baseName(n))),
    pool
  )
  const images = [...directImages, ...fromPool.found]

  const converted = convertNote(
    text,
    note.name,
    images.map((f) => f.name)
  )
  const existing = posts.find((p) => p.slug === converted.slug)
  if (
    existing &&
    !confirm(
      `There's already a post at /${SECTION}/${converted.slug}/ ("${existing.front.title}"). Replace it with this note?` +
        (existing.front.draft
          ? ""
          : " It's live: saving updates the live post.")
    )
  )
    return

  // Uploads start as drafts, unless they replace a live post.
  const front = {
    ...converted.front,
    draft: existing ? existing.front.draft : true,
  }
  if (front.draft !== true) delete front.draft
  openEditor(existing ?? null, {
    slug: converted.slug,
    front,
    // Linked below, once the photos are cleaned, so names match what's attached.
    body: convertNote(text, note.name, []).body,
  })
  if (existing) {
    // Replacing: the note's images take over the folder.
    for (const f of existing.files) {
      const name = f.path.slice(`${PREFIX}${existing.slug}/`.length)
      if (name !== "index.md") draft!.removed.add(name)
    }
  }
  const used = images.filter((f) => converted.images.has(f.name))
  const errors = await addImages(used)
  draft!.dirty = true
  renderImages()

  const messages = [...converted.warnings, ...fromPool.notes, ...errors]
  if (fromPool.found.length)
    messages.unshift(
      `Found ${fromPool.found.map((f) => f.name).join(", ")} in the folder.`
    )
  const missing = missingImages()
  say(
    `Converted "${note.name}". Check it, then Save draft or Preview.` +
      (messages.length ? "\n" + messages.map((w) => `• ${w}`).join("\n") : "") +
      (missing.length ? "\n• Some images are missing: see Images below." : ""),
    missing.length || errors.length ? "error" : "info"
  )
}

// --- wiring -----------------------------------------------------------------------------

function wire() {
  $("signin-form").addEventListener("submit", (e) => {
    e.preventDefault()
    const token = $<HTMLInputElement>("token").value.trim()
    const remember = $<HTMLInputElement>("remember").checked
    void busy(
      ($("signin-form") as HTMLFormElement).querySelector("button"),
      () => signIn(token, remember)
    )
  })
  $("signout").addEventListener("click", signOut)
  $("new-post").addEventListener("click", () => openEditor(null))
  $("refresh").addEventListener(
    "click",
    (e) => void busy(e.currentTarget as HTMLButtonElement, () => loadPosts())
  )

  const uploadInput = $<HTMLInputElement>("upload")
  uploadInput.addEventListener("change", () => {
    const direct = [...(uploadInput.files ?? [])]
    uploadInput.value = ""
    void busy(null, () => upload({ direct, pool: [] }))
  })
  const drop = $("dropzone")
  drop.addEventListener("dragover", (e) => {
    e.preventDefault()
    drop.classList.add("over")
  })
  drop.addEventListener("dragleave", () => drop.classList.remove("over"))
  drop.addEventListener("drop", (e) => {
    e.preventDefault()
    drop.classList.remove("over")
    // The drop's items are only readable during this event: grab them now.
    const entries = [...(e.dataTransfer?.items ?? [])]
      .map((i) => i.webkitGetAsEntry?.())
      .filter((x): x is FileSystemEntry => !!x)
    const files = [...(e.dataTransfer?.files ?? [])]
    void busy(null, async () =>
      upload(
        entries.length ? await readDrop(entries) : { direct: files, pool: [] }
      )
    )
  })

  const imageInput = $<HTMLInputElement>("add-images")
  imageInput.addEventListener("change", () => {
    const files = [...(imageInput.files ?? [])]
    imageInput.value = ""
    void busy(null, async () => {
      const errors = await addImages(files)
      if (errors.length) say(errors.join("\n"), "error")
    })
  })
  const folderInput = $<HTMLInputElement>("find-folder")
  folderInput.webkitdirectory = true // pick a folder, not files
  folderInput.addEventListener("change", () => {
    const files = [...(folderInput.files ?? [])]
    folderInput.value = ""
    void busy(null, () => findInFolder(files))
  })

  $("editor-form").addEventListener("input", () => {
    if (draft) draft.dirty = true
  })
  $("body").addEventListener("input", renderMissing)
  $("title").addEventListener("input", () => {
    // New posts: the URL follows the title until it's edited by hand.
    const slug = field("slug")
    if (draft && !draft.original && !slug.dataset.touched)
      slug.value = slugify(field("title").value)
  })
  $("slug").addEventListener("input", (e) => {
    ;(e.currentTarget as HTMLInputElement).dataset.touched = "1"
  })
  $("editor-form").addEventListener("submit", (e) => {
    e.preventDefault()
    void busy($("save") as HTMLButtonElement, saveDraft)
  })
  const button = (id: string, work: () => Promise<void>) =>
    $(id).addEventListener(
      "click",
      (e) => void busy(e.currentTarget as HTMLButtonElement, work)
    )
  button("preview", preview)
  button("publish", publish)
  button("unpublish", unpublish)
  button("delete", remove)
  $("cancel").addEventListener("click", () => {
    if (draft?.dirty && !confirm("Discard your changes?")) return
    draft = null
    waitGeneration++
    clearSay()
    show("list")
  })
  window.addEventListener("beforeunload", (e) => {
    if (draft?.dirty) e.preventDefault()
  })

  $<HTMLAnchorElement>("deploys").href =
    `https://github.com/${links.repo}/actions`
}

async function start() {
  wire()
  const token =
    sessionStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY)
  $<HTMLInputElement>("remember").checked =
    localStorage.getItem(TOKEN_KEY) !== null
  if (!token) {
    show("signin")
    return
  }
  const ok = await busy(null, async () => {
    await signIn(token, localStorage.getItem(TOKEN_KEY) !== null)
    return true
  })
  if (!ok) show("signin")
}

void start()
