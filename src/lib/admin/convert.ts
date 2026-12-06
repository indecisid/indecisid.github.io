// Turning an Obsidian note into a post, and reading/writing a post's index.md.
// Pure functions: no browser or network code, so tests run them in Node.
//
// Obsidian syntax is kept (the site renders it at build time, see
// src/lib/markdown/obsidian.ts). What changes on the way in:
//   - only public properties are kept (title, date, description, tags, draft)
//   - %% comments %% are removed: the repo is public, so they must never reach it
//   - Sid's header line "Sunday | 29 November 2026 | 10:41 AM" becomes the date
//   - embedded images are renamed to clean file names, and the embeds rewritten

import YAML from "yaml"
import { slugify } from "../slug.ts"

export interface PostFront {
  title: string
  date: string
  description?: string
  tags?: string[]
  draft?: boolean
}

export interface ConvertedNote {
  slug: string
  front: PostFront
  body: string
  /** Original image name (as uploaded) -> file name in the post's folder. */
  images: Map<string, string>
  /** Images the note embeds that weren't uploaded. */
  missing: string[]
  warnings: string[]
}

export const IMAGE_RE = /\.(jpe?g|png|webp|avif|heic|heif|gif)$/i

// --- frontmatter ------------------------------------------------------------

const FRONTMATTER_RE = /^---\n([\s\S]*?)\n?---[ \t]*(?:\n|$)/

export function splitFrontmatter(text: string): {
  data: Record<string, unknown>
  body: string
} {
  text = text.replace(/\r\n?/g, "\n").replace(/^﻿/, "")
  if (!text.startsWith("---\n")) return { data: {}, body: text }
  const m = FRONTMATTER_RE.exec(text)
  if (!m)
    throw new Error("The properties block starts with --- but never closes.")
  let data: unknown
  try {
    data = YAML.parse(m[1]) ?? {}
  } catch (e) {
    throw new Error(`The properties aren't valid YAML: ${(e as Error).message}`)
  }
  if (typeof data !== "object" || Array.isArray(data))
    throw new Error("The properties must be key: value pairs.")
  return {
    data: data as Record<string, unknown>,
    body: text.slice(m[0].length),
  }
}

/** A post's index.md as stored in the repo. */
export function parsePost(text: string): { front: PostFront; body: string } {
  const { data, body } = splitFrontmatter(text)
  return { front: pickPublic(data, ""), body: body.replace(/^\n+/, "") }
}

export function serializePost(front: PostFront, body: string): string {
  const clean: Record<string, unknown> = {
    title: front.title,
    date: front.date,
  }
  if (front.description) clean.description = front.description
  if (front.tags?.length) clean.tags = front.tags
  if (front.draft) clean.draft = true
  return `---\n${YAML.stringify(clean)}---\n\n${body.trim()}\n`
}

function dateString(value: unknown): string {
  if (value instanceof Date) return value.toISOString().replace(/\.000Z$/, "Z")
  return String(value ?? "").trim()
}

export function parseTags(value: unknown): string[] {
  const list = Array.isArray(value)
    ? value
    : String(value ?? "").split(/[\s,]+/)
  return list.map((t) => String(t).replace(/^#/, "").trim()).filter(Boolean)
}

function pickPublic(
  data: Record<string, unknown>,
  fallbackTitle: string
): PostFront {
  const front: PostFront = {
    title:
      typeof data.title === "string" && data.title.trim()
        ? data.title.trim()
        : fallbackTitle,
    date: dateString(data.date),
  }
  if (data.description != null && String(data.description).trim())
    front.description = String(data.description).trim()
  const tags = parseTags(data.tags)
  if (tags.length) front.tags = tags
  if (data.draft === true) front.draft = true
  return front
}

// --- checks shared by upload and editor ----------------------------------------

export function validateFront(front: PostFront): string[] {
  const errors: string[] = []
  if (!front.title.trim()) errors.push("The post needs a title.")
  if (!front.date) errors.push("The post needs a date (YYYY-MM-DD).")
  else if (Number.isNaN(new Date(front.date).getTime()))
    errors.push(`"${front.date}" isn't a date. Use YYYY-MM-DD.`)
  return errors
}

// --- dates ------------------------------------------------------------------------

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

const HEADER_RE =
  /^\s*[A-Za-z]+\s*\|\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s*\|\s*(\d{1,2}):(\d{2})\s*([AP]M)\s*$/i

/** Sid's note template starts with "Sunday | 29 November 2026 | 10:41 AM". */
export function dateFromHeader(
  body: string
): { date: string; body: string } | null {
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
  lines.splice(i, 1)
  return {
    date: `${year}-${pad(month + 1)}-${pad(day)}T${pad(hour)}:${mm}:00`,
    body: lines.join("\n").replace(/^\n+/, ""),
  }
}

export function today(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// --- body ---------------------------------------------------------------------------

/** Remove %% comments %%, leaving fenced code blocks alone. */
export function stripComments(body: string): string {
  const parts = body.split(/(^(?:```|~~~)[^\n]*\n[\s\S]*?^(?:```|~~~)[ \t]*$)/m)
  return parts
    .map((part, i) => (i % 2 === 1 ? part : part.replace(/%%[\s\S]*?%%/g, "")))
    .join("")
    .replace(/\n{3,}/g, "\n\n")
}

const EMBED_WIKI = /!\[\[([^\]|#]+)((?:#[^\]|]*)?(?:\|[^\]]*)?)\]\]/g
const EMBED_MD = /!\[([^\]]*)\]\(\s*<?([^)>]+?)>?\s*\)/g

function decode(target: string): string {
  try {
    return decodeURIComponent(target.trim())
  } catch {
    return target.trim()
  }
}

function baseName(p: string): string {
  return p.split("/").pop() ?? p
}

/** Image file names a post's body embeds (as written, relative to the post folder). */
export function embeddedImages(body: string): string[] {
  const names = new Set<string>()
  for (const m of body.matchAll(EMBED_WIKI)) {
    const t = decode(m[1])
    if (IMAGE_RE.test(t)) names.add(t)
  }
  for (const m of body.matchAll(EMBED_MD)) {
    const t = decode(m[2])
    if (!/^[a-z]+:/i.test(t) && IMAGE_RE.test(t))
      names.add(t.replace(/^\.\//, ""))
  }
  return [...names]
}

/** The name an uploaded image gets in the post folder: slugified, .png or .jpg. */
export function cleanImageName(original: string, taken: Set<string>): string {
  const base = baseName(original).replace(/\.[^.]+$/, "")
  const ext = /\.png$/i.test(original) ? ".png" : ".jpg"
  const stem = slugify(base) || "image"
  let name = `${stem}${ext}`
  for (let n = 2; taken.has(name); n++) name = `${stem}-${n}${ext}`
  taken.add(name)
  return name
}

/**
 * Point a body's image embeds at uploaded files: each embed whose file name
 * matches an upload (case-insensitively, like Obsidian) is rewritten to the
 * clean name the file gets in the post folder. Embeds that already name a file
 * in `taken` are left alone; the rest are reported as missing.
 */
export function linkImages(
  body: string,
  uploaded: string[],
  taken: Set<string>,
  known: Map<string, string> = new Map()
): { body: string; images: Map<string, string>; missing: string[] } {
  const byName = new Map(uploaded.map((u) => [baseName(u).toLowerCase(), u]))
  const images = known
  const missing: string[] = []
  const rename = (target: string): string | null => {
    const original = byName.get(baseName(target).toLowerCase())
    if (!original) {
      if (!taken.has(target) && !missing.includes(target)) missing.push(target)
      return null
    }
    let name = images.get(original)
    if (!name) {
      name = cleanImageName(original, taken)
      images.set(original, name)
    }
    return name
  }

  body = body.replace(EMBED_WIKI, (whole, target: string, rest: string) => {
    const t = decode(target)
    if (!IMAGE_RE.test(t)) return whole // a note embed: shown as text on the site
    const name = rename(t)
    return name ? `![[${name}${rest}]]` : whole
  })
  body = body.replace(EMBED_MD, (whole, alt: string, target: string) => {
    const t = decode(target).replace(/^\.\//, "")
    if (/^[a-z]+:/i.test(t) || !IMAGE_RE.test(t)) return whole
    const name = rename(t)
    return name ? `![${alt}](./${name})` : whole
  })
  return { body, images, missing }
}

/**
 * Turn an uploaded note into a post.
 * `uploaded` lists the image files uploaded with it; `taken` the file names
 * already in the post's folder (when replacing a post), so new ones don't clash.
 */
export function convertNote(
  text: string,
  fileName: string,
  uploaded: string[],
  taken: Set<string> = new Set()
): ConvertedNote {
  const warnings: string[] = []
  const { data, body: rawBody } = splitFrontmatter(text)
  let body = rawBody
  const front = pickPublic(data, fileName.replace(/\.md$/i, "").trim())

  if (!front.date) {
    const fromHeader = dateFromHeader(body)
    if (fromHeader) {
      front.date = fromHeader.date
      body = fromHeader.body
    } else {
      front.date = today()
      warnings.push(
        "The note has no date, so it's dated today. Change it below if that's wrong."
      )
    }
  }

  const dropped = Object.keys(data).filter(
    (k) =>
      !["title", "date", "description", "tags", "draft", "slug"].includes(k)
  )
  if (dropped.length)
    warnings.push(`Private properties left out: ${dropped.join(", ")}.`)

  const before = body
  body = stripComments(body)
  if (body !== before) warnings.push("%% comments %% removed.")

  const slug = slugify(
    typeof data.slug === "string" && data.slug.trim() ? data.slug : front.title
  )

  const linked = linkImages(body, uploaded, taken)
  body = linked.body
  const { images, missing } = linked

  const unused = uploaded.filter((u) => !images.has(u))
  if (unused.length)
    warnings.push(
      `Not embedded in the note, so not uploaded: ${unused.map(baseName).join(", ")}.`
    )

  return { slug, front, body: body.trim(), images, missing, warnings }
}
