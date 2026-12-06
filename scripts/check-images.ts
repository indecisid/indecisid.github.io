// Fail if any image under src/content still carries metadata (EXIF, GPS, XMP,
// IPTC). The repo is public: a photo's location must never reach it.
// Runs in CI before every deploy, and in `npm run doctor`.
//
//   npm run check:images

import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const CONTENT = path.join(ROOT, "src", "content")
const IMAGE = /\.(avif|gif|heic|heif|jpe?g|png|tiff?|webp)$/i
/** Bigger than this is allowed, but slows the repo and the build. */
const WARN_BYTES = 5 * 1024 * 1024

async function* images(dir: string): AsyncGenerator<string> {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) yield* images(full)
    else if (IMAGE.test(entry.name)) yield full
  }
}

export async function checkImages(): Promise<{
  problems: string[]
  warnings: string[]
  count: number
}> {
  const problems: string[] = []
  const warnings: string[] = []
  let count = 0
  for await (const file of images(CONTENT)) {
    count++
    const name = path.relative(ROOT, file)
    try {
      const meta = await sharp(file).metadata()
      const found = [
        meta.exif && "EXIF",
        meta.xmp && "XMP",
        meta.iptc && "IPTC",
      ].filter(Boolean)
      if (found.length)
        problems.push(`${name}: has ${found.join(", ")} metadata`)
    } catch (e) {
      problems.push(
        `${name}: can't be read as an image (${(e as Error).message})`
      )
    }
    const { size } = await fs.stat(file)
    if (size > WARN_BYTES)
      warnings.push(
        `${name}: ${(size / 1024 / 1024).toFixed(1)} MB, consider a smaller copy`
      )
  }
  return { problems, warnings, count }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { problems, warnings, count } = await checkImages()
  for (const w of warnings) console.warn(`warning: ${w}`)
  if (problems.length) {
    console.error(problems.map((p) => `✗ ${p}`).join("\n"))
    console.error(
      "\nRemove the metadata before publishing (the admin portal does this on upload)."
    )
    process.exit(1)
  }
  console.log(`✓ ${count} image(s) in src/content, none with metadata`)
}
