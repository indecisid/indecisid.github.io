// Run with: npm test
// Renders Obsidian-flavoured Markdown the way the site does and checks the HTML.

import assert from "node:assert/strict"
import { test } from "node:test"
import { markdownToHtml } from "satteri"
import {
  createObsidianPlugin,
  type ObsidianOptions,
} from "../src/lib/markdown/obsidian.ts"

const published = new Set(["other-post"])
const defaults: ObsidianOptions = {
  resolveLink: (t) =>
    published.has(t.toLowerCase().replace(/\s+/g, "-"))
      ? `../${t.toLowerCase().replace(/\s+/g, "-")}/`
      : null,
  checkImage: (name) => {
    if (name.startsWith("missing")) throw new Error(`no ${name}`)
  },
}

async function render(md: string, opts = defaults) {
  const { html } = markdownToHtml(md, {
    features: { math: true },
    mdastPlugins: [createObsidianPlugin(() => opts)],
  })
  return html
}

test("comments are removed, inline and across paragraphs", async () => {
  const html = await render(
    "Keep %%secret%% this.\n\n%% start\n\nhidden **para**\n\nend %%\n\nAfter."
  )
  assert.match(html, /Keep\s+this\./)
  assert.doesNotMatch(html, /secret|hidden|para|start|end/)
  assert.match(html, /<p>After\.<\/p>/)
})

test("%% inside code is left alone", async () => {
  const html = await render("`a %% b`\n\n```\nx %% y\n```")
  assert.match(html, /a %% b/)
  assert.match(html, /x %% y/)
})

test("highlights", async () => {
  assert.match(await render("a ==marked text== b"), /<mark>marked text<\/mark>/)
  assert.doesNotMatch(await render("x == y == z"), /<mark>/)
})

test("wikilinks: published post becomes a link, unknown stays text", async () => {
  const html = await render(
    "[[Other Post]] [[Other Post|alias]] [[Other Post#Some Heading]] [[Nope]] [[#Local Bit]]"
  )
  assert.match(html, /<a href="..\/other-post\/">Other Post<\/a>/)
  assert.match(html, /<a href="..\/other-post\/">alias<\/a>/)
  assert.match(html, /href="..\/other-post\/#some-heading"/)
  assert.match(html, /Nope/)
  assert.doesNotMatch(html, /href="[^"]*nope/i)
  assert.match(html, /<a href="#local-bit">Local Bit<\/a>/)
})

test("image embeds: alt text, width, spaces, note embeds", async () => {
  const html = await render(
    "![[my photo.jpg|A photo]]\n\n![[small.png|200]]\n\n![[Some Note]]"
  )
  assert.match(html, /<img src="\.\/my%20photo\.jpg" alt="A photo">/)
  assert.match(html, /<img src="\.\/small\.png" alt="" width="200">/)
  assert.match(html, /<p>Some Note<\/p>/)
})

test("a missing image fails the build", async () => {
  await assert.rejects(render("![[missing.png]]"), /no missing\.png/)
})

test("callouts: title, default title, folding, nesting", async () => {
  const html = await render(
    [
      "> [!note] My title",
      "> Body **bold**.",
      "",
      "> [!TIP]",
      "> Only body.",
      "",
      "> [!warning]- Folded",
      "> Hidden.",
      "",
      "> [!faq]+ Open",
      "> > [!bug] Inner",
      "> > Nested.",
      "",
      "> plain quote",
    ].join("\n")
  )
  assert.match(
    html,
    /<div class="callout" data-callout="note"[^>]*><p class="callout-title">My title<\/p>/
  )
  assert.match(html, /Body <strong>bold<\/strong>\./)
  assert.match(
    html,
    /data-callout="tip"[^>]*><p class="callout-title">Tip<\/p>/
  )
  assert.match(
    html,
    /<details class="callout" data-callout="warning"[^>]*><summary class="callout-title">Folded<\/summary>/
  )
  assert.match(html, /data-callout-type="faq" open><summary/)
  assert.match(
    html,
    /data-callout="danger"[^>]*><p class="callout-title">Inner<\/p>/
  )
  assert.match(html, /<blockquote>\s*<p>plain quote<\/p>/)
  assert.doesNotMatch(html, /\[!/)
})

test("inline footnotes join normal footnotes", async () => {
  const html = await render("One[^a] and two^[inline note].\n\n[^a]: Normal.")
  assert.match(html, /inline note/)
  assert.match(html, /Normal\./)
  assert.doesNotMatch(html, /\^\[/)
  assert.equal(html.match(/data-footnote-ref/g)?.length, 2)
})

test("tags and block ids", async () => {
  const html = await render(
    "Hello #life and #2026-plans, not a#b or #123. ^abc-1"
  )
  assert.match(html, /<span class="tag">#life<\/span>/)
  assert.match(html, /<span class="tag">#2026-plans<\/span>/)
  assert.doesNotMatch(html, /#b<\/span>|#123<\/span>/)
  assert.doesNotMatch(html, /\^abc-1/)
})

test("math renders to MathML", async () => {
  const html = await render("Inline $e^{i\\pi}$.\n\n$$\n\\int_0^1 x^2\\,dx\n$$")
  assert.match(html, /<math/)
  assert.match(
    html,
    /<div class="math"><span class="katex-display">|<div class="math"><span class="katex"/
  )
  assert.doesNotMatch(html, /\$/)
})

test("plain markdown is untouched", async () => {
  const md =
    "# Title\n\nSome *text* with [a link](https://example.com).\n\n- a\n- b"
  const { html: plain } = markdownToHtml(md, { features: { math: true } })
  assert.equal(await render(md), plain)
})
