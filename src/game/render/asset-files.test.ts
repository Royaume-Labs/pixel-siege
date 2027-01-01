import { closeSync, openSync, readdirSync, readSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const PNG = "89504e470d0a1a0a"

const filesIn = (folder: string): string[] => {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name)
    return entry.isDirectory() ? filesIn(path) : [path]
  })
}

/** Whether the header of a model or bitmap matches its file. */
const readable = (path: string) => {
  const header = Buffer.alloc(12)
  const file = openSync(path, "r")

  try {
    readSync(file, header, 0, header.length, 0)
  } finally {
    closeSync(file)
  }

  if (path.endsWith(".png")) return header.toString("hex", 0, 8) === PNG

  return header.toString("ascii", 0, 4) === "glTF" && header.readUInt32LE(8) === statSync(path).size
}

describe("supplied asset files", () => {
  it("are all readable models and bitmaps", () => {
    // The pictures of the wardrobe and the attachments are not tracked: never required of a checkout.
    const files = filesIn("public/assets").filter((path) => /\.(glb|png)$/.test(path) && !/pictures[\\/](wardrobe|attachments)/.test(path))
    const invalid = files.filter((path) => !readable(path))

    expect(files.length).toBeGreaterThan(2000)
    expect(invalid).toEqual([])
  }, 60_000)
})
