// Run with: npm test
// The admin portal's logic: note conversion, metadata detection, and commits
// (against a fake GitHub, so nothing touches the real repository).

import assert from "node:assert/strict"
import { test } from "node:test"
import sharp from "sharp"
import {
  convertNote,
  embeddedImages,
  linkImages,
  parsePost,
  serializePost,
  stripComments,
} from "../src/lib/admin/convert.ts"
import { Repo, fromBase64, type Change } from "../src/lib/admin/github.ts"
import { findMetadata } from "../src/lib/admin/images.ts"

// --- conversion --------------------------------------------------------------------

test("note: private properties dropped, public kept, slug from title", () => {
  const note = `---
title: My Trip!
date: 2026-11-29
tags: [travel, "#life"]
description: A trip.
mood: tired
location: home address
---
Hello`
  const r = convertNote(note, "whatever.md", [])
  assert.equal(r.slug, "my-trip")
  assert.deepEqual(r.front, {
    title: "My Trip!",
    date: "2026-11-29",
    description: "A trip.",
    tags: ["travel", "life"],
  })
  assert.match(r.warnings.join(), /mood, location/)
  assert.doesNotMatch(serializePost(r.front, r.body), /mood|home address/)
})

test("note: title from file name, date from the header line", () => {
  const r = convertNote(
    "\nSunday | 29 November 2026 | 10:41 PM\n\nBody",
    "Late Night.md",
    []
  )
  assert.equal(r.front.title, "Late Night")
  assert.equal(r.front.date, "2026-11-29T22:41:00")
  assert.equal(r.body, "Body")
})

test("note: no date at all gets today, with a warning", () => {
  const r = convertNote("Body", "x.md", [])
  assert.match(r.front.date, /^\d{4}-\d{2}-\d{2}$/)
  assert.match(r.warnings.join(), /no date/)
})

test("note: draft and slug properties are respected", () => {
  const r = convertNote(
    "---\ndraft: true\nslug: Custom URL\ndate: 2026-01-01\n---\nx",
    "a.md",
    []
  )
  assert.equal(r.front.draft, true)
  assert.equal(r.slug, "custom-url")
})

test("comments are removed, but not inside code fences", () => {
  const out = stripComments(
    "a %%secret%% b\n\n%% multi\nline %%\n\n```\nx %% y %% z\n```\n"
  )
  assert.doesNotMatch(out, /secret|multi/)
  assert.match(out, /x %% y %% z/)
})

test("images: embeds matched to uploads by name and renamed", () => {
  const body =
    "![[Photo 1.JPG|A beach]]\n![[photo 1.jpg|300]]\n![alt](attachments/Diagram.png)\n![[Missing.jpg]]\n![[Other note]]\n![web](https://x.test/a.jpg)"
  const r = convertNote(body, "n.md", [
    "Photo 1.jpg",
    "Diagram.png",
    "unused.jpg",
  ])
  assert.equal(r.images.get("Photo 1.jpg"), "photo-1.jpg")
  assert.equal(r.images.get("Diagram.png"), "diagram.png")
  assert.match(r.body, /!\[\[photo-1\.jpg\|A beach\]\]/)
  assert.match(r.body, /!\[\[photo-1\.jpg\|300\]\]/)
  assert.match(r.body, /!\[alt\]\(\.\/diagram\.png\)/)
  assert.match(r.body, /!\[\[Other note\]\]/)
  assert.match(r.body, /https:\/\/x\.test\/a\.jpg/)
  assert.deepEqual(r.missing, ["Missing.jpg"])
  assert.match(r.warnings.join(), /unused\.jpg/)
  assert.deepEqual(embeddedImages(r.body).sort(), [
    "Missing.jpg",
    "diagram.png",
    "photo-1.jpg",
  ])
})

test("images: names don't clash with files already in the folder", () => {
  const r = linkImages("![[cat.jpeg]]", ["cat.jpeg"], new Set(["cat.jpg"]))
  assert.match(r.body, /!\[\[cat-2\.jpg\]\]/)
})

test("images: embeds of files already in the folder aren't missing", () => {
  const r = linkImages("![[cat.jpg]]", [], new Set(["cat.jpg"]))
  assert.deepEqual(r.missing, [])
})

test("post round-trip", () => {
  const front = {
    title: "T: colon",
    date: "2026-12-06",
    tags: ["a"],
    draft: true,
  }
  const md = serializePost(front, "\nBody **x**\n")
  assert.deepEqual(parsePost(md), { front, body: "Body **x**\n" })
})

// --- metadata --------------------------------------------------------------------------

const pixel = () =>
  sharp({ create: { width: 8, height: 8, channels: 3, background: "#c00" } })
const gps = {
  IFD0: { Make: "TestCam" },
  IFD3: { GPSLatitudeRef: "N", GPSLatitude: "51/1 30/1 0/1" },
}

test("metadata: found in JPEG, PNG and WebP that have it", async () => {
  for (const format of ["jpeg", "png", "webp"] as const) {
    const bytes = await pixel().withExif(gps).toFormat(format).toBuffer()
    assert.ok(findMetadata(new Uint8Array(bytes)).includes("EXIF"), format)
  }
})

test("metadata: clean files pass", async () => {
  for (const format of ["jpeg", "png", "webp"] as const) {
    const bytes = await pixel().toFormat(format).toBuffer()
    assert.deepEqual(findMetadata(new Uint8Array(bytes)), [], format)
  }
})

test("metadata: the repo's own images have no EXIF, XMP or IPTC (what CI checks)", async () => {
  const fs = await import("node:fs/promises")
  for (const f of ["small.png", "test-photo.jpg"]) {
    const bytes = await fs.readFile(
      `src/content/blog/obsidian-markdown-test/${f}`
    )
    const found = findMetadata(new Uint8Array(bytes))
    assert.ok(
      !found.some((k) => ["EXIF", "XMP", "IPTC"].includes(k)),
      `${f}: ${found}`
    )
  }
})

test("metadata: unknown formats are refused", () => {
  assert.throws(
    () => findMetadata(new TextEncoder().encode("<svg></svg>")),
    /Unknown/
  )
})

// --- commits ----------------------------------------------------------------------------

function fakeGitHub(headSha = "head1") {
  const calls: { method: string; path: string; body?: any }[] = []
  let head = headSha
  const fetch = (async (url: string, init: RequestInit) => {
    const path = url.replace("https://api.github.com/repos/o/r", "")
    const body = init.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ method: init.method ?? "GET", path, body })
    const json = (status: number, data: unknown) =>
      new Response(JSON.stringify(data), { status })
    if (path === "/git/ref/heads/main")
      return json(200, { object: { sha: head } })
    if (path.startsWith("/git/commits/"))
      return json(200, { tree: { sha: "tree0" } })
    if (path === "/git/blobs") return json(201, { sha: `blob${calls.length}` })
    if (path === "/git/trees") return json(201, { sha: "tree1" })
    if (path === "/git/commits") return json(201, { sha: "commit1" })
    if (path === "/git/refs/heads/main") {
      if (body.sha && head !== headSha)
        return json(422, { message: "not a fast forward" })
      head = body.sha
      return json(200, {})
    }
    return json(404, { message: "Not Found" })
  }) as typeof globalThis.fetch
  return { calls, fetch, move: (sha: string) => (head = sha) }
}

test("commit: one commit with uploads, moves and deletes", async () => {
  const gh = fakeGitHub()
  const repo = new Repo({
    owner: "o",
    repo: "r",
    branch: "main",
    token: "t",
    fetch: gh.fetch,
  })
  const changes: Change[] = [
    { path: "src/content/blog/a/index.md", content: "hi" },
    { path: "src/content/blog/a/p.jpg", content: new Uint8Array([1, 2, 3]) },
    { path: "src/content/blog/a/kept.png", sha: "abc" },
    { path: "src/content/blog/old/index.md", delete: true },
  ]
  assert.equal(await repo.commit("post: add", changes, "head1"), "commit1")

  const blobs = gh.calls.filter((c) => c.path === "/git/blobs")
  assert.equal(
    new TextDecoder().decode(fromBase64(blobs[0].body.content)),
    "hi"
  )
  assert.deepEqual([...fromBase64(blobs[1].body.content)], [1, 2, 3])
  const tree = gh.calls.find((c) => c.path === "/git/trees")!.body
  assert.equal(tree.base_tree, "tree0")
  assert.deepEqual(
    tree.tree.map((e: any) => [e.path, e.sha]),
    [
      ["src/content/blog/a/index.md", "blob3"],
      ["src/content/blog/a/p.jpg", "blob4"],
      ["src/content/blog/a/kept.png", "abc"],
      ["src/content/blog/old/index.md", null],
    ]
  )
  const commit = gh.calls.find(
    (c) => c.path === "/git/commits" && c.method === "POST"
  )!.body
  assert.deepEqual(commit.parents, ["head1"])
  const ref = gh.calls.find((c) => c.method === "PATCH")!.body
  assert.deepEqual(ref, { sha: "commit1", force: false })
})

test("commit: refused if the branch moved since the page loaded", async () => {
  const gh = fakeGitHub()
  gh.move("someone-else")
  const repo = new Repo({
    owner: "o",
    repo: "r",
    branch: "main",
    token: "t",
    fetch: gh.fetch,
  })
  await assert.rejects(
    repo.commit("x", [], "head1"),
    /changed since this page loaded/
  )
  assert.ok(!gh.calls.some((c) => c.method !== "GET"), "nothing written")
})

test("errors: a bad token gets a plain explanation", async () => {
  const fetch = (async () =>
    new Response("{}", { status: 401 })) as unknown as typeof globalThis.fetch
  const repo = new Repo({
    owner: "o",
    repo: "r",
    branch: "main",
    token: "bad",
    fetch,
  })
  await assert.rejects(repo.canPush(), /didn't accept the token/)
})

test("isAncestor: asks GitHub to compare the two commits", async () => {
  const statuses: Record<string, string> = {
    "a...b": "ahead",
    "b...a": "behind",
  }
  const fetch = (async (u: string) => {
    const key = u.split("/compare/")[1]
    return new Response(JSON.stringify({ status: statuses[key] }), {
      status: 200,
    })
  }) as unknown as typeof globalThis.fetch
  const repo = new Repo({
    owner: "o",
    repo: "r",
    branch: "main",
    token: "t",
    fetch,
  })
  assert.equal(await repo.isAncestor("a", "b"), true)
  assert.equal(await repo.isAncestor("b", "a"), false)
  assert.equal(await repo.isAncestor("a", "a"), true)
})
