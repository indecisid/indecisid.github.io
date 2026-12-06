// Photos are cleaned in the browser before they're committed: the repo is
// public, and a photo's EXIF can say where it was taken.
//
// cleanImage() redraws the photo on a canvas (which carries no metadata over),
// caps its size, then findMetadata() scans the bytes to prove nothing is left.
// CI's `npm run check:images` checks again before every deploy.

export const MAX_SIDE = 2400

/** Kinds of metadata found in a JPEG, PNG or WebP file. Empty means clean. */
export function findMetadata(bytes: Uint8Array): string[] {
  const found = new Set<string>()
  const ascii = (from: number, length: number) =>
    String.fromCharCode(...bytes.subarray(from, from + length))

  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    // JPEG: walk the segments up to the image data.
    let i = 2
    while (i + 4 <= bytes.length) {
      if (bytes[i] !== 0xff) throw new Error("Not a valid JPEG.")
      const marker = bytes[i + 1]
      if (
        marker === 0xd8 ||
        (marker >= 0xd0 && marker <= 0xd7) ||
        marker === 0x01
      ) {
        i += 2
        continue
      }
      if (marker === 0xda || marker === 0xd9) break // image data starts / end
      const length = (bytes[i + 2] << 8) | bytes[i + 3]
      const data = i + 4
      if (marker === 0xe1) {
        if (ascii(data, 6) === "Exif\0\0") found.add("EXIF")
        else if (ascii(data, 28).startsWith("http://ns.adobe.com/x"))
          found.add("XMP")
        else found.add("APP1")
      } else if (marker === 0xed) found.add("IPTC")
      else if (marker === 0xfe) found.add("comment")
      else if (marker >= 0xe3 && marker <= 0xef)
        found.add(`APP${marker - 0xe0}`)
      i += 2 + length
    }
    return [...found]
  }

  if (ascii(1, 3) === "PNG") {
    let i = 8
    while (i + 8 <= bytes.length) {
      const length =
        ((bytes[i] << 24) |
          (bytes[i + 1] << 16) |
          (bytes[i + 2] << 8) |
          bytes[i + 3]) >>>
        0
      const type = ascii(i + 4, 4)
      if (type === "eXIf") found.add("EXIF")
      else if (type === "iTXt" || type === "tEXt" || type === "zTXt") {
        found.add(ascii(i + 8, 17) === "XML:com.adobe.xmp" ? "XMP" : "text")
      } else if (type === "tIME") found.add("timestamp")
      if (type === "IEND") break
      i += 12 + length
    }
    return [...found]
  }

  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") {
    let i = 12
    while (i + 8 <= bytes.length) {
      const type = ascii(i, 4)
      const length =
        (bytes[i + 4] |
          (bytes[i + 5] << 8) |
          (bytes[i + 6] << 16) |
          (bytes[i + 7] << 24)) >>>
        0
      if (type === "EXIF") found.add("EXIF")
      if (type === "XMP ") found.add("XMP")
      i += 8 + length + (length % 2)
    }
    return [...found]
  }

  throw new Error("Unknown image format.")
}

export interface CleanedImage {
  bytes: Uint8Array
  width: number
  height: number
}

/** Re-encode a photo without metadata, at most MAX_SIDE px on its long side. Browser only. */
export async function cleanImage(
  file: Blob,
  asPng: boolean
): Promise<CleanedImage> {
  let bitmap: ImageBitmap
  try {
    // Applies the EXIF rotation first, so the photo stays the right way up.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  } catch {
    throw new Error(
      "This browser can't open it. HEIC photos need converting to JPEG first (or upload from Safari)."
    )
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Couldn't draw the image.")
  if (!asPng) {
    ctx.fillStyle = "#fff" // JPEG has no transparency
    ctx.fillRect(0, 0, width, height)
  }
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, asPng ? "image/png" : "image/jpeg", 0.85)
  )
  if (!blob) throw new Error("Couldn't re-encode the image.")
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const left = findMetadata(bytes)
  if (left.length)
    throw new Error(
      `Metadata still present after cleaning (${left.join(", ")}). Not uploading it.`
    )
  return { bytes, width, height }
}
