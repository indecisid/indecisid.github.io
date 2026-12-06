// Obsidian-flavoured Markdown, rendered at build time.
//
// Posts are plain .md files, however they reach the repo (admin portal, a
// copy-paste from Obsidian, or written by hand). This plugin teaches Astro's
// Markdown processor (Sätteri) the Obsidian syntax it doesn't know:
//
//   %% comment %%            removed, even across paragraphs
//   ==highlight==            <mark>
//   [[Note]] [[Note|alias]]  a link if that post is published, plain text if not
//   [[Note#Heading]]         link to the heading
//   ![[photo.jpg|alt]]       image from the post's own folder (|300 is a width)
//   ![[Other note]]          plain text (note embeds aren't supported)
//   > [!note] Title          callout; [!tip]- folds closed, [!tip]+ folds open
//   text^[inline footnote]   footnote
//   #tag                     styled tag
//   paragraph ^block-id      the ^block-id is removed
//   $x$ and $$x$$            math, rendered to MathML (no CSS, fonts or JS)
//
// The transform works on a plain copy of the Markdown tree, so it can be tested
// without Astro (see tests/obsidian.test.ts).

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { slug as headingSlug } from "github-slugger"
import katex from "katex"
import { defineMdastPlugin } from "satteri"

export interface MdNode {
  type: string
  value?: string
  url?: string
  alt?: string | null
  children?: MdNode[]
  [key: string]: unknown
}

export interface ObsidianOptions {
  /** URL of the published post a [[wikilink]] points to, or null if there's none. */
  resolveLink?: (target: string) => string | null
  /** Throw if an embedded image is missing. Gets the name as written in the note. */
  checkImage?: (name: string) => void
}

const IMAGE_EXTS = /\.(avif|gif|heic|heif|jpe?g|png|svg|webp)$/i

/** The same rule the admin portal uses to turn a title into a URL. */
export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

const text = (value: string): MdNode => ({ type: "text", value })
const html = (value: string): MdNode => ({ type: "html", value })

// --- %% comments %% ---------------------------------------------------------

/** Containers that are dropped when a comment leaves them empty. */
const DROP_WHEN_EMPTY = new Set([
  "paragraph",
  "heading",
  "emphasis",
  "strong",
  "delete",
  "link",
  "listItem",
  "list",
  "blockquote",
  "tableCell",
])

function stripComments(root: MdNode) {
  let inComment = false

  const walk = (node: MdNode): MdNode | null => {
    if (node.type === "text") {
      const parts = (node.value ?? "").split("%%")
      let out = ""
      parts.forEach((part, i) => {
        if (i > 0) inComment = !inComment
        if (!inComment) out += part
      })
      return out ? { ...node, value: out } : null
    }
    if (!node.children) return inComment ? null : node
    const hadChildren = node.children.length > 0
    const children = node.children
      .map(walk)
      .filter((n): n is MdNode => n !== null)
    if (hadChildren && children.length === 0 && DROP_WHEN_EMPTY.has(node.type))
      return null
    return { ...node, children }
  }

  root.children = walk(root)?.children ?? []
}

// --- ^block-ids --------------------------------------------------------------

function stripBlockIds(node: MdNode) {
  if (node.type === "paragraph" || node.type === "heading") {
    const last = node.children?.at(-1)
    if (last?.type === "text" && last.value)
      last.value = last.value.replace(/(^|\s+)\^[A-Za-z0-9-]+\s*$/, "")
  }
  node.children?.forEach(stripBlockIds)
}

// --- inline syntax inside text ------------------------------------------------

const INLINE =
  /(!?)\[\[([^\]\n]+)\]\]|==([^\s=](?:[^=\n]*?[^\s=])?)==|\^\[([^\]\n]+)\]|(?<=^|[\s(])#((?=[\p{L}\p{N}_/-]*[\p{L}_/-])[\p{L}\p{N}_/-]+)/gu

/** Leave these alone: links can't nest, and code is code. */
const NO_INLINE = new Set(["link", "linkReference", "code", "inlineCode"])

interface InlineState {
  opts: ObsidianOptions
  footnotes: MdNode[]
}

function parseTarget(raw: string) {
  const [targetAndHeading, ...rest] = raw.split("|")
  const option = rest.join("|").trim()
  const hash = targetAndHeading.indexOf("#")
  const target = (
    hash === -1 ? targetAndHeading : targetAndHeading.slice(0, hash)
  ).trim()
  const heading =
    hash === -1
      ? ""
      : targetAndHeading
          .slice(hash + 1)
          .replace(/^\^/, "")
          .trim()
  return { target, heading, option }
}

function embed(raw: string, state: InlineState): MdNode {
  const { target, option } = parseTarget(raw)
  if (!IMAGE_EXTS.test(target)) return text(option || target)
  state.opts.checkImage?.(target)
  const size = /^(\d+)(?:x(\d+))?$/.exec(option)
  const image: MdNode = {
    type: "image",
    url: encodeURI(`./${target}`),
    alt: size ? "" : option,
    title: null,
  }
  if (size) {
    image.data = {
      hProperties: {
        width: Number(size[1]),
        ...(size[2] ? { height: Number(size[2]) } : {}),
      },
    }
  }
  return image
}

function wikilink(raw: string, state: InlineState): MdNode {
  const { target, heading, option } = parseTarget(raw)
  const label =
    option || (heading ? (target ? `${target} › ${heading}` : heading) : target)
  const anchor = heading ? `#${headingSlug(heading)}` : ""
  const base = target ? state.opts.resolveLink?.(target) : ""
  if (base == null) return text(label)
  return {
    type: "link",
    url: base + anchor,
    title: null,
    children: [text(label)],
  }
}

function splitText(value: string, state: InlineState): MdNode[] {
  const out: MdNode[] = []
  let last = 0
  for (const m of value.matchAll(INLINE)) {
    if (m.index > last) out.push(text(value.slice(last, m.index)))
    last = m.index + m[0].length
    const [, bang, link, mark, footnote, tag] = m
    if (link !== undefined) {
      out.push(bang ? embed(link, state) : wikilink(link, state))
    } else if (mark !== undefined) {
      out.push(html("<mark>"), text(mark), html("</mark>"))
    } else if (footnote !== undefined) {
      const id = `inline-${state.footnotes.length + 1}`
      state.footnotes.push({
        type: "footnoteDefinition",
        identifier: id,
        label: id,
        children: [{ type: "paragraph", children: [text(footnote)] }],
      })
      out.push({ type: "footnoteReference", identifier: id, label: id })
    } else if (tag !== undefined) {
      out.push(html('<span class="tag">'), text(`#${tag}`), html("</span>"))
    }
  }
  if (last === 0) return [text(value)]
  if (last < value.length) out.push(text(value.slice(last)))
  return out
}

function transformInline(node: MdNode, state: InlineState) {
  if (!node.children || NO_INLINE.has(node.type)) return
  node.children = node.children.flatMap((child) => {
    if (child.type === "text") return splitText(child.value ?? "", state)
    transformInline(child, state)
    return [child]
  })
}

// --- > [!callouts] -----------------------------------------------------------

const CALLOUT = /^\[!([\w-]+)\]([+-]?)[ \t]*(.*)$/

/** Obsidian's aliases, grouped by the colour they share. */
const CALLOUT_KIND: Record<string, string> = {
  note: "note",
  info: "note",
  todo: "note",
  abstract: "quote",
  summary: "quote",
  tldr: "quote",
  quote: "quote",
  cite: "quote",
  tip: "tip",
  hint: "tip",
  important: "tip",
  success: "tip",
  check: "tip",
  done: "tip",
  question: "warning",
  help: "warning",
  faq: "warning",
  warning: "warning",
  caution: "warning",
  attention: "warning",
  failure: "danger",
  fail: "danger",
  missing: "danger",
  danger: "danger",
  error: "danger",
  bug: "danger",
  example: "example",
}

function plainText(nodes: MdNode[]): string {
  return nodes
    .map((n) =>
      n.type === "text" ? (n.value ?? "") : plainText(n.children ?? [])
    )
    .join("")
}

/** Turn a blockquote that starts with [!type] into a callout, or return null. */
function callout(quote: MdNode): MdNode[] | null {
  const first = quote.children?.[0]
  const firstText =
    first?.type === "paragraph" ? first.children?.[0] : undefined
  if (firstText?.type !== "text") return null
  const value = firstText.value ?? ""
  const newline = value.indexOf("\n")
  const firstLine = newline === -1 ? value : value.slice(0, newline)
  const m = CALLOUT.exec(firstLine)
  if (!m || !first?.children) return null
  const [, rawType, fold, titleStart] = m
  const type = rawType.toLowerCase()

  // The title is the rest of the first line, which may include formatting.
  const inline = first.children
  let titleNodes: MdNode[]
  let bodyNodes: MdNode[]
  if (newline !== -1) {
    titleNodes = [text(titleStart)]
    bodyNodes = [text(value.slice(newline + 1)), ...inline.slice(1)]
  } else {
    const breakAt = inline.findIndex(
      (n, i) =>
        i > 0 &&
        (n.type === "break" || (n.type === "text" && n.value?.includes("\n")))
    )
    const end = breakAt === -1 ? inline.length : breakAt
    titleNodes = [text(titleStart), ...inline.slice(1, end)]
    bodyNodes = inline.slice(end)
    const head = bodyNodes[0]
    if (head?.type === "break") bodyNodes.shift()
    else if (head?.type === "text" && head.value) {
      const nl = head.value.indexOf("\n")
      const titleTail = head.value.slice(0, nl)
      if (titleTail) titleNodes.push(text(titleTail))
      bodyNodes[0] = text(head.value.slice(nl + 1))
    }
  }
  const title =
    plainText(titleNodes).trim() || type.charAt(0).toUpperCase() + type.slice(1)

  const body: MdNode[] = []
  if (bodyNodes.some((n) => n.type !== "text" || n.value?.trim()))
    body.push({ ...first, children: bodyNodes })
  body.push(...(quote.children ?? []).slice(1))

  const kind = CALLOUT_KIND[type] ?? "note"
  const attrs = `class="callout" data-callout="${kind}" data-callout-type="${escapeHtml(type)}"`
  if (fold) {
    return [
      html(
        `<details ${attrs}${fold === "+" ? " open" : ""}><summary class="callout-title">${escapeHtml(title)}</summary><div class="callout-body">`
      ),
      ...body,
      html("</div></details>"),
    ]
  }
  return [
    html(
      `<div ${attrs}><p class="callout-title">${escapeHtml(title)}</p><div class="callout-body">`
    ),
    ...body,
    html("</div></div>"),
  ]
}

function transformCallouts(node: MdNode) {
  if (!node.children) return
  node.children = node.children.flatMap((child) => {
    transformCallouts(child)
    return (child.type === "blockquote" && callout(child)) || [child]
  })
}

// --- math --------------------------------------------------------------------

function transformMath(node: MdNode) {
  if (!node.children) return
  node.children = node.children.map((child) => {
    if (child.type === "math" || child.type === "inlineMath") {
      const displayMode = child.type === "math"
      const rendered = katex.renderToString(child.value ?? "", {
        displayMode,
        output: "mathml",
        throwOnError: false,
      })
      return html(
        displayMode ? `<div class="math">${rendered}</div>` : rendered
      )
    }
    transformMath(child)
    return child
  })
}

// --- the whole transform ------------------------------------------------------

/** Rewrite a Markdown tree in place. Pure apart from the callbacks in `opts`. */
export function transformObsidian(root: MdNode, opts: ObsidianOptions = {}) {
  stripComments(root)
  stripBlockIds(root)
  const state: InlineState = { opts, footnotes: [] }
  transformInline(root, state)
  transformCallouts(root)
  transformMath(root)
  root.children = [...(root.children ?? []), ...state.footnotes]
}

// --- wiring into Astro ---------------------------------------------------------

/**
 * Options for a post stored as src/content/<section>/<slug>/index.md:
 * images sit next to it, and other posts are its section's siblings.
 */
export function optionsForFile(file: string): ObsidianOptions {
  const postDir = path.dirname(file)
  const contentDir = path.dirname(path.dirname(postDir))
  return {
    checkImage(name) {
      if (!fs.existsSync(path.join(postDir, name)))
        throw new Error(
          `${path.relative(process.cwd(), file)} embeds "${name}", but there's no such file in the post's folder.`
        )
    },
    resolveLink(target) {
      const slug = slugify(target)
      if (!slug) return null
      const sections = fs
        .readdirSync(contentDir, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
      for (const section of sections) {
        const post = path.join(contentDir, section, slug, "index.md")
        if (!fs.existsSync(post)) continue
        if (/^draft:\s*true\s*$/m.test(fs.readFileSync(post, "utf8"))) continue
        return (
          path.relative(postDir, path.join(contentDir, section, slug)) + "/"
        )
      }
      return null
    },
  }
}

/** The plugin, with options worked out per document (tests pass their own). */
export function createObsidianPlugin(
  optionsFor: (fileURL: URL | undefined) => ObsidianOptions
) {
  return defineMdastPlugin({
    name: "obsidian",
    before(root, ctx) {
      const tree = JSON.parse(JSON.stringify(root)) as MdNode
      transformObsidian(tree, optionsFor(ctx.fileURL))
      // Plain objects in, so the processor rebuilds the tree from our copy.
      ctx.replaceNode(root, tree as never)
    },
  })
}

export const obsidian = createObsidianPlugin((fileURL) =>
  fileURL ? optionsForFile(fileURLToPath(fileURL)) : {}
)
