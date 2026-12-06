// The admin portal at /admin/: sign in with a GitHub token, then add, upload,
// edit and delete posts. Each save is one commit; the deploy workflow publishes it.
// Runs only in the browser. Markup lives in src/pages/admin/index.astro.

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
  /** Slug as it is in the repo; null for a new post. */
  original: string | null
  files: RepoFile[]
  pending: Map<string, PendingImage>
  /** Uploaded file name -> clean name, so re-adding the same photo doesn't duplicate it. */
  uploadedNames: Map<string, string>
  removed: Set<string>
  dirty: boolean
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

// --- state --------------------------------------------------------------------------

const [owner, repoName] = links.repo.split("/")
let repo: Repo | null = null
let head = ""
let posts: Post[] = []
let draft: Draft | null = null

function liveUrl(slug: string) {
  return new URL(url(`${SECTION}/${slug}/`), location.origin).href
}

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
}

function signOut() {
  if (draft?.dirty && !confirm("Discard your unsaved changes?")) return
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
  repo = null
  draft = null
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
    const slug = f.path.slice(PREFIX.length).split("/")[0]
    if (!f.path.slice(PREFIX.length).includes("/")) continue // e.g. .gitkeep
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
  show("list")
}

function renderList() {
  const list = $("posts")
  if (!posts.length) {
    list.replaceChildren(h("p", { class: "muted" }, "No posts yet."))
    return
  }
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
        p.front.draft
          ? h("span", { class: "badge" }, "draft")
          : h(
              "a",
              {
                href: liveUrl(p.slug),
                target: "_blank",
                rel: "noopener",
                class: "muted",
              },
              "view"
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
  draft = {
    original: post?.slug ?? null,
    files: post?.files ?? [],
    pending: new Map(),
    uploadedNames: new Map(),
    removed: new Set(),
    dirty: false,
  }
  const front = prefill?.front ?? post?.front ?? { title: "", date: today() }
  field("title").value = front.title
  field("date").value = front.date
  field("description").value = front.description ?? ""
  field("tags").value = (front.tags ?? []).join(", ")
  field<HTMLInputElement>("draft").checked = front.draft === true
  field("slug").value = prefill?.slug ?? post?.slug ?? ""
  delete field("slug").dataset.touched
  field("body").value = prefill?.body ?? post?.body ?? ""
  $("editor-heading").textContent = post
    ? `Edit: ${post.front.title}`
    : "New post"
  $("delete").hidden = !post
  $("view-live").hidden = !post || post.front.draft === true
  if (post) $<HTMLAnchorElement>("view-live").href = liveUrl(post.slug)
  renderImages()
  show("editor")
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
}

/** Clean and add photos to the open post, pointing matching embeds at them. */
async function addImages(files: File[]) {
  if (!draft) return
  const d = draft
  const errors: string[] = []
  const taken = new Set(imageNames())
  const named = new Map<string, File>()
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
      named.set(file.name, file)
    } catch (e) {
      errors.push(`${file.name}: ${(e as Error).message}`)
    }
  }
  const body = field<HTMLTextAreaElement>("body")
  body.value = linkImages(
    body.value,
    [...named.keys()],
    new Set(imageNames()),
    new Map(d.uploadedNames)
  ).body
  d.dirty = true
  renderImages()
  if (errors.length) say(errors.join("\n"), "error")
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
  if (field<HTMLInputElement>("draft").checked) front.draft = true
  const slug = field("slug").value.trim() || slugify(front.title)
  return { front, slug, body: stripComments(field("body").value) }
}

async function save() {
  if (!repo || !draft) return
  const d = draft
  const { front, slug, body } = readForm()
  const errors = validateFront(front)
  if (!slug || slugify(slug) !== slug)
    errors.push(
      `"${slug}" can't be a URL. Use lowercase letters, numbers and dashes.`
    )
  if (slug !== d.original && posts.some((p) => p.slug === slug))
    errors.push(
      `There's already a post at /${SECTION}/${slug}/. Choose another URL.`
    )
  const have = new Set(imageNames())
  const missing = embeddedImages(body).filter((n) => !have.has(n))
  if (missing.length)
    errors.push(
      `The post embeds images that aren't attached: ${missing.join(", ")}. Add them under Images.`
    )
  if (errors.length) {
    say(errors.join("\n"), "error")
    return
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

  const verb = d.original ? "update" : "add"
  const sha = await repo.commit(`post: ${verb} "${front.title}"`, changes, head)
  d.dirty = false
  for (const img of d.pending.values()) URL.revokeObjectURL(img.preview)
  await loadPosts(sha)
  say(
    front.draft
      ? `Saved "${front.title}" as a draft. It's not on the site. `
      : `Saved "${front.title}". It goes live in a minute or two, once the deploy finishes. `,
    "ok",
    front.draft ? undefined : { href: liveUrl(slug), text: "Open it" }
  )
}

async function remove() {
  if (!repo || !draft?.original) return
  const post = posts.find((p) => p.slug === draft!.original)
  if (
    !post ||
    !confirm(
      `Delete "${post.front.title}" and its images? This removes it from the site.`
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
  say(
    `Deleted "${post.front.title}". It's gone from the site after the next deploy.`,
    "ok"
  )
}

// --- upload -----------------------------------------------------------------------------

async function upload(files: File[]) {
  clearSay()
  const notes = files.filter((f) => /\.md$/i.test(f.name))
  if (notes.length !== 1) {
    say(
      notes.length
        ? "Upload one note at a time, with its images."
        : "Pick a .md note (and its images).",
      "error"
    )
    return
  }
  const note = notes[0]
  const images = files.filter((f) => f !== note)
  const converted = convertNote(
    await note.text(),
    note.name,
    images.map((f) => f.name)
  )
  const existing = posts.find((p) => p.slug === converted.slug)
  if (
    existing &&
    !confirm(
      `There's already a post at /${SECTION}/${converted.slug}/ ("${existing.front.title}"). Replace it with this note?`
    )
  )
    return

  openEditor(existing ?? null, {
    slug: converted.slug,
    front: converted.front,
    // Re-link below, after the images are cleaned, so names match what's attached.
    body: convertNote(await note.text(), note.name, []).body,
  })
  if (existing) {
    // Replacing: the note's images take over the folder.
    for (const f of existing.files) {
      const name = f.path.slice(`${PREFIX}${existing.slug}/`.length)
      if (name !== "index.md") draft!.removed.add(name)
    }
  }
  const used = images.filter((f) => converted.images.has(f.name))
  await addImages(used)
  draft!.dirty = true
  renderImages()
  const messages = [...converted.warnings]
  if (converted.missing.length)
    messages.push(
      `The note embeds images you didn't upload: ${converted.missing.join(", ")}. Add them under Images before saving.`
    )
  say(
    `Converted "${note.name}". Check it over, then Save.${messages.length ? "\n" + messages.map((w) => `• ${w}`).join("\n") : ""}`,
    converted.missing.length ? "error" : "info"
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
    const files = [...(uploadInput.files ?? [])]
    uploadInput.value = ""
    void busy(null, () => upload(files))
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
    void busy(null, () => upload([...(e.dataTransfer?.files ?? [])]))
  })

  const imageInput = $<HTMLInputElement>("add-images")
  imageInput.addEventListener("change", () => {
    const files = [...(imageInput.files ?? [])]
    imageInput.value = ""
    void busy(null, () => addImages(files))
  })

  $("editor-form").addEventListener("input", () => {
    if (draft) draft.dirty = true
  })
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
    void busy($("save") as HTMLButtonElement, save)
  })
  $("delete").addEventListener(
    "click",
    (e) => void busy(e.currentTarget as HTMLButtonElement, remove)
  )
  $("cancel").addEventListener("click", () => {
    if (draft?.dirty && !confirm("Discard your changes?")) return
    draft = null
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
