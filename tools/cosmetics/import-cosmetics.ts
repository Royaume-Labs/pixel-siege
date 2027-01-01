/*
 * Turns the pictures of the cosmetics of the owner, the finishes of a shot and
 * the boosts of XP as their Blockbench scenes render them, into the pictures
 * the game serves, and the list of the ones it has.
 *
 *   node --import ./server/alias.ts tools/cosmetics/import-cosmetics.ts <cosmetics folder>
 *
 * The delivery lists its files in `cosmetics.json`, an entry a picture, with
 * the ids of `shot-finishes.ts` and of `boosts.ts`; its other kinds are not
 * this tool's. A picture is measured before it is taken, and refused unless
 * its subject is whole (nothing on the border of the picture), centred, at
 * the scale and the place of the others of its kind, pixel-true (every pixel
 * shown or hidden, none antialiased) and its own (no other picture of its
 * kind shows the same); a finish shows the three colours of its finish alone
 * over the steel of the barrel. A picture taken is cut to its subject, the
 * same rectangle for its kind, and nothing else of the delivery reaches the
 * game: the frames of the interface keep a margin of their own. Its
 * Blockbench scene, its names in English, is kept under `art/ui/`. A picture
 * refused or absent leaves nothing: the catalogue of its kind says which the
 * game has, and the interface does without for the others.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { BOOSTS } from "@/game/data/boosts"
import { finishOf, SHOT_FINISHES } from "@/game/data/shot-finishes"
import { decodePng, encodePng, type Image } from "../shared/png.ts"

const PICTURES = "public/assets/pictures"
const SOURCES = "art/ui"
const CATALOGUES = "src/game/data"
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
/** Share of a side by which the centre of the subject may stand off the middle of the picture. */
const OFF_CENTRE = 0.05
/** Chroma under which a colour is a shade of the steel of the barrel, not a colour of its own. */
const STEEL = 24

export interface ImportPaths {
  /** Where the folders of the kinds go, `finishes` and `boosts`. */
  pictures?: string
  sources?: string
  /** Where the catalogues go, `finish-pictures.json` and `boost-pictures.json`. */
  catalogues?: string
}

/** A rectangle of pixels: where it starts, how wide and how tall it is. */
export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** A picture of the delivery as it was measured, before anything was cut. */
export interface Measured {
  id: string
  /** The size of the picture as it comes. */
  width: number
  height: number
  /** The smallest box around every pixel that shows. */
  subject: Box
  /** Where the centre of the subject stands from the middle of the picture, in pixels. */
  offCentre: [number, number]
}

export interface Imported {
  /** What was taken, in the order of the game. */
  taken: Measured[]
  /** What was left out, and why. */
  refused: {
    id: string
    why: string
  }[]
  /** What the game knows and the delivery has no picture of. */
  missing: string[]
}

/** A kind of the list of the delivery: what the game knows of it, and where what is taken goes. */
interface Kind {
  /** The table of the game as the delivery names its entries, in the order of the game. */
  rows: {
    id: string
    name: string
  }[]
  /** The folder of its pictures under `pictures`, and of its scenes under `sources`. */
  folder: string
  catalogue: string
  /** The colours a picture of the kind must show alone over the greys, `null` when it may show any. */
  colours: (id: string) => ReadonlySet<number> | null
}

interface Entry {
  id: string
  name: string
  kind: string
  file: string
}

const KINDS: Readonly<Record<string, Kind>> = {
  finish: {
    rows: SHOT_FINISHES.map(({ id, name }) => ({ id, name })),
    folder: "finishes",
    catalogue: "finish-pictures.json",
    colours: (id) => {
      const { flashCore, flashOuter, tracer } = finishOf(id)!

      return new Set([flashCore, flashOuter, tracer])
    },
  },
  boost: {
    rows: Object.values(BOOSTS).map(({ id, name }) => ({ id, name })),
    folder: "boosts",
    catalogue: "boost-pictures.json",
    colours: () => null,
  },
}

const hex = (colour: number) => `#${colour.toString(16).padStart(6, "0")}`

const key = ({ x, y, width, height }: Box) => `${x},${y} ${width}x${height}`

/** The bytes of one PNG of the delivery, refusing anything else. */
const png = (file: string, from: string): Buffer => {
  const path = resolve(from, file)

  if (!path.startsWith(from + sep)) throw new Error(`Outside the delivery: ${file}`)

  const bytes = readFileSync(path)

  if (!bytes.subarray(0, 8).equals(PNG)) throw new Error(`Not a PNG: ${file}`)

  return bytes
}

/** The Blockbench scene of a picture, beside it in the delivery, every name in it English: what `art/` keeps. */
const source = (file: string, from: string): Buffer => {
  const bytes = readFileSync(resolve(from, file.replace(/\.png$/, ".bbmodel")))
  const model = JSON.parse(bytes.toString("utf8")) as {
    name?: string
    elements?: { name?: string }[]
    groups?: { name?: string }[]
    textures?: { name?: string }[]
  }
  const names = [
    model.name,
    ...(model.elements ?? []).map(({ name }) => name),
    ...(model.groups ?? []).map(({ name }) => name),
    ...(model.textures ?? []).map(({ name }) => name),
  ]

  for (const name of names) {
    if (name && /[^ -~]/.test(name)) throw new Error(`${file}: "${name}" is not English`)
  }

  return bytes
}

/**
 * The subject of a picture and its faults, all the ones it has: a picture
 * nothing shows in, a subject that reaches the border of the picture, one off
 * the middle, pixels neither shown nor hidden; and, for a kind with colours,
 * a colour missing, pixels in a colour of their own.
 */
const look = (
  id: string,
  image: Image,
  colours: ReadonlySet<number> | null,
): {
  measured: Measured | null
  faults: string[]
} => {
  const { width, height, data } = image
  const shown = new Set<number>()
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  let blended = 0
  let foreign = 0

  for (let at = 0; at < data.length; at += 4) {
    const alpha = data[at + 3]!

    if (alpha === 0) continue

    const pixel = at / 4
    const x = pixel % width
    const y = (pixel - x) / width
    const red = data[at]!
    const green = data[at + 1]!
    const blue = data[at + 2]!

    left = Math.min(left, x)
    top = Math.min(top, y)
    right = Math.max(right, x)
    bottom = Math.max(bottom, y)
    if (alpha !== 255) blended += 1

    const colour = (red << 16) | (green << 8) | blue

    if (colours?.has(colour)) shown.add(colour)
    else if (colours && Math.max(red, green, blue) - Math.min(red, green, blue) > STEEL) foreign += 1
  }

  if (right < left) return {
    measured: null,
    faults: ["nothing shows in it"],
  }

  const subject = { x: left, y: top, width: right - left + 1, height: bottom - top + 1 }
  const offCentre: [number, number] = [(left + right + 1) / 2 - width / 2, (top + bottom + 1) / 2 - height / 2]
  const edges = [left === 0 && "left", top === 0 && "top", right === width - 1 && "right", bottom === height - 1 && "bottom"].filter(Boolean)

  const faults: string[] = []

  if (edges.length) faults.push(`its subject reaches the border of the picture: ${edges.join(", ")}`)

  if (Math.abs(offCentre[0]) > width * OFF_CENTRE || Math.abs(offCentre[1]) > height * OFF_CENTRE) {
    faults.push(`its subject stands off the middle of the picture, ${offCentre[0]} px right and ${offCentre[1]} px down`)
  }

  if (blended) faults.push(`${blended} pixels neither shown nor hidden`)

  for (const colour of colours ?? []) if (!shown.has(colour)) faults.push(`none of its colour ${hex(colour)}`)

  if (foreign) faults.push(`${foreign} pixels in a colour of their own`)

  return {
    measured: { id, width, height, subject, offCentre },
    faults,
  }
}

/** The subject alone, cut out of the picture: the same pixels, nothing scaled nor moved. */
const cut = (image: Image, box: Box): Buffer => {
  const data = new Uint8Array(box.width * box.height * 4)

  for (let row = 0; row < box.height; row++) {
    const from = ((box.y + row) * image.width + box.x) * 4
    data.set(image.data.subarray(from, from + box.width * 4), row * box.width * 4)
  }

  return encodePng(box.width, box.height, data)
}

/** The box most of the sound pictures hold their subject in; a tie goes to the first of the delivery. */
const shared = (sound: Measured[]): Box => {
  const counts = new Map<
    string,
    {
      box: Box
      count: number
    }
  >()

  for (const { subject } of sound) {
    const seen = counts.get(key(subject))

    if (seen) seen.count += 1
    else counts.set(key(subject), { box: subject, count: 1 })
  }

  return [...counts.values()].reduce((first, next) => (next.count > first.count ? next : first)).box
}

/** Takes the pictures of one kind: the sound ones are cut and written with their scenes, the others are said. */
const take = (kind: string, known: Kind, entries: Entry[], from: string, pictures: string, sources: string, catalogues: string): Imported => {
  const sound: {
    measured: Measured
    image: Image
    file: string
  }[] = []
  const faults = new Map<string, string>()

  for (const entry of entries) {
    const row = known.rows.find(({ id }) => id === entry.id)

    if (!row) throw new Error(`Unknown ${kind}: ${entry.id}`)
    if (faults.has(entry.id) || sound.some(({ measured }) => measured.id === entry.id)) throw new Error(`Twice in the delivery: ${entry.id}`)
    if (entry.name !== row.name) throw new Error(`${entry.file} says "${entry.name}", the game says "${row.name}"`)

    const image = decodePng(png(entry.file, from))
    const looked = look(entry.id, image, known.colours(entry.id))

    if (looked.measured && !looked.faults.length) sound.push({ measured: looked.measured, image, file: entry.file })
    else faults.set(entry.id, looked.faults.join("; "))
  }

  // Nothing sound: every one is said below, and nothing is written but an empty catalogue.
  const box = sound.length ? shared(sound.map(({ measured }) => measured)) : null
  const taken: Measured[] = []
  const cuts = new Map<string, Buffer>()

  rmSync(join(pictures, known.folder), { recursive: true, force: true })
  mkdirSync(join(pictures, known.folder), { recursive: true })
  mkdirSync(join(sources, known.folder), { recursive: true })
  mkdirSync(catalogues, { recursive: true })

  // The order of the game, not of the delivery.
  for (const { id } of known.rows) {
    const found = sound.find(({ measured }) => measured.id === id)

    if (!found || !box) continue

    if (key(found.measured.subject) !== key(box)) {
      faults.set(id, `its subject stands at ${key(found.measured.subject)}, the others at ${key(box)}`)
      continue
    }

    const picture = cut(found.image, box)
    const same = [...cuts].find(([, bytes]) => bytes.equals(picture))

    if (same) {
      faults.set(id, `the same picture as ${same[0]}`)
      continue
    }

    const scene = source(found.file, from)

    writeFileSync(join(pictures, known.folder, `${id}.png`), picture)
    writeFileSync(join(sources, known.folder, `${id}.bbmodel`), scene)
    taken.push(found.measured)
    cuts.set(id, picture)
  }

  // One line, as the formatter of the repository lays the file out.
  writeFileSync(join(catalogues, known.catalogue), `[${taken.map(({ id }) => JSON.stringify(id)).join(", ")}]\n`)

  const refused = known.rows.flatMap(({ id }) => (faults.has(id) ? [{ id, why: faults.get(id)! }] : []))
  const missing = known.rows.filter(({ id }) => !taken.some((taken) => taken.id === id) && !faults.has(id)).map(({ id }) => id)

  return { taken, refused, missing }
}

/** Imports the cosmetics of a delivery, a kind at a time; what each gave. */
export const importCosmetics = (root: string, { pictures = PICTURES, sources = SOURCES, catalogues: written = CATALOGUES }: ImportPaths = {}) => {
  const from = resolve(root)
  const entries = JSON.parse(readFileSync(join(from, "cosmetics.json"), "utf8")) as Entry[]
  const done: Record<string, Imported> = {}

  for (const [kind, known] of Object.entries(KINDS))
    done[kind] = take(
      kind,
      known,
      entries.filter((entry) => entry.kind === kind),
      from,
      pictures,
      sources,
      written,
    )

  return done
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error("Missing the cosmetics folder")

  const done = importCosmetics(process.argv[2])

  for (const [kind, { taken, refused, missing }] of Object.entries(done)) {
    for (const { id, width, height, subject, offCentre } of taken) {
      console.log(`${kind} ${id}: ${width}x${height}, subject ${key(subject)}, ${offCentre[0]} px right and ${offCentre[1]} px down of the middle: taken`)
    }

    for (const { id, why } of refused) console.log(`${kind} ${id}: refused, ${why}`)

    for (const id of missing) console.log(`${kind} ${id}: no picture in the delivery`)

    console.log(`${kind}: ${taken.length} pictures taken, ${refused.length} refused, ${missing.length} missing`)
  }
}
