/*
 * Turns the wardrobe of the owner into the models of the game: the bare
 * soldier with its clips, one file of pieces per collection, and the catalogue.
 *
 *   node --import ./server/alias.ts tools/character/import-wardrobe.ts <unzipped wardrobe folder>
 *
 * The delivery names its slots, its collections and its pieces in French; the
 * game reads English, through `delivery-ids.ts`. The French stays in the keys
 * of the delivery read below; the display names are the player's.
 *
 * The exports draw one mesh per cube. They are merged here into one mesh per
 * bone and per piece, so that a soldier costs a few draw calls.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { append, decode, emptyShape, Glb, load, read, type Node } from "../shared/glb-merge.ts"
import { playerBlue } from "../shared/player-blue.ts"
import { writePieces } from "../shared/wardrobe-pieces.ts"
import { COLLECTION_IDS as COLLECTIONS, isDeliveredPiece, SLOT_IDS as SLOTS, pieceId } from "@/game/data/delivery-ids"
/** The keys of the lists of the delivery, as it writes them. */
const PACK = {
  slots: "emplacements",
  collections: "collections",
  name: "nom",
  category: "categorie",
  wardrobe: "vestiaire",
  catalogue: "catalogue",
  outfits: "tenues",
  number: "num",
  pieces: "pieces",
  slot: "emplacement",
}
/** The slot of the delivery the player wears their colour on. */
const DELIVERED_PATCH = "ecusson"
/** The pieces of the delivery, by the id it gives them. */
const CRESTS = ["dos_10", "ch_haut_01", "ch_dos_01", "ch_dos_02", "sa_dos_03"]
/** Red that says something else: the medical cross, the flags, a blood group. */
const KEEP_RED = ["ecusson_05", "gn_ecusson_01", "gn_ecusson_04", "gn_ecusson_10"]
/** Names that said the colour the patch no longer has. */
const RENAMED: Record<string, string> = { ecusson_01: "Couronne bleue", sa_ecusson_01: "Mon bleu" }

const MODELS = "public/assets/models/character"
const PIECES = "public/assets/models/wardrobe"
const CATALOGUE = "src/game/data/wardrobe-catalogue.json"

export interface Piece {
  id: string
  slot: string
  /** Display name (French). */
  name: string
}

export interface Outfit {
  number: number
  /** Display name (French). */
  name: string
  pieces: Record<string, string>
}

export interface Collection {
  id: string
  /** Display name (French). */
  name: string
  category: string
  pieces: Piece[]
  outfits: Outfit[]
}

/** One collection of the delivery: what the catalogue keeps, and where its export stands. */
export interface Delivered extends Collection {
  /** The glTF export of the delivery, relative to its folder. */
  source: string
}

const isPlayerPatch = (name: string) => {
  const [piece = "", bone] = name.split("__")

  if (!bone || KEEP_RED.includes(piece)) return false

  return piece.includes(DELIVERED_PATCH) || CRESTS.includes(piece)
}

/** The skeleton with the cubes of the body alone, and every clip. */
const writeSoldier = (path: string, source: ReturnType<typeof load>) => {
  const { gltf, data } = source
  const glb = new Glb()
  const nodes: Node[] = []
  const kept = new Map<number, number>()
  const keep = (index: number): number => {
    const node = gltf.nodes[index]!
    const copy: Node = {
      ...node,
      children: [],
    }
    const at = nodes.push(copy) - 1
    kept.set(index, at)
    const body = emptyShape()

    for (const child of node.children ?? []) {
      const next = gltf.nodes[child]!

      if (next.name.includes("__")) continue

      if (next.mesh === undefined) copy.children!.push(keep(child))
      else append(body, gltf, data, next)
    }

    const name = `body_${node.name}`
    const mesh = glb.mesh(name, [body])
    if (mesh !== null) copy.children!.push(nodes.push({ name, mesh }) - 1)
    if (!copy.children!.length) delete copy.children
    return at
  }
  const roots = gltf.scenes[0]!.nodes.map(keep)
  const animations = gltf.animations.map(({ name, samplers, channels }) => {
    const times = new Map<number, number>()
    return {
      name,
      samplers: samplers.map(({ input, output, interpolation }) => {
        let time = times.get(input)

        if (time === undefined) {
          time = glb.accessor(read(gltf, data, input), "SCALAR", false, true)
          times.set(input, time)
        }

        return {
          input: time,
          output: glb.accessor(read(gltf, data, output), gltf.accessors[output]!.type),
          interpolation,
        }
      }),
      channels: channels.map(({ sampler, target }) => ({
        sampler,
        target: { ...target, node: kept.get(target.node)! },
      })),
    }
  })
  glb.write(path, { nodes, roots, image: decode(gltf.images[0]!.uri), sampler: gltf.samplers[0], animations })
}

/** The delivery, in English from its keys on; its display names in French. */
export const readDelivery = (
  root: string,
): {
  slots: string[]
  collections: Delivered[]
} => {
  const text = (entry: Record<string, unknown>, key: string): string => (typeof entry[key] === "string" ? (entry[key] as string) : "")
  const list = (entry: Record<string, unknown>, key: string): Record<string, unknown>[] =>
    Array.isArray(entry[key]) ? (entry[key] as Record<string, unknown>[]) : []
  const pack = JSON.parse(readFileSync(join(root, "collections.json"), "utf8")) as Record<string, unknown>
  // The accented names are only in the readable list.
  const names = new Map(
    [...readFileSync(join(root, "COLLECTIONS.txt"), "utf8").matchAll(/(\w+_\d\d) \(((?:[^()]|\([^()]*\))*)\)/g)].map((match) => [match[1]!, match[2]!]),
  )

  return {
    slots: list(pack, PACK.slots)
      .map(String)
      .map((slot) => SLOTS[slot] ?? slot),
    collections: list(pack, PACK.collections).map((entry) => {
      const delivered = text(entry, "id")
      const id = COLLECTIONS[delivered]

      if (!id) throw new Error(`Unknown collection: ${delivered}`)

      const catalogue = JSON.parse(readFileSync(join(root, text(entry, PACK.catalogue)), "utf8")) as Record<string, unknown>
      const slotOf = (delivered: string, piece: string) => {
        const slot = SLOTS[delivered]

        if (!slot) throw new Error(`${piece}: unknown slot`)

        return slot
      }
      const rename = (piece: string) => {
        if (!isDeliveredPiece(piece)) throw new Error(`Unknown piece: ${piece}`)

        return pieceId(piece)
      }

      return {
        id,
        name: text(entry, PACK.name),
        category: text(entry, PACK.category),
        source: text(entry, PACK.wardrobe),
        pieces: list(catalogue, PACK.pieces).map((piece) => {
          const deliveredPiece = text(piece, "id")
          const name = RENAMED[deliveredPiece] ?? names.get(deliveredPiece)

          if (!name) throw new Error(`${deliveredPiece} has no name in COLLECTIONS.txt`)

          return {
            id: rename(deliveredPiece),
            slot: slotOf(text(piece, PACK.slot), deliveredPiece),
            name,
          }
        }),
        outfits: list(entry, PACK.outfits).map((outfit) => ({
          number: Number(outfit[PACK.number] ?? 0),
          name: text(outfit, PACK.name),
          pieces: Object.fromEntries(
            Object.entries((outfit[PACK.pieces] ?? {}) as Record<string, string>).map(([delivered, piece]) => [
              slotOf(delivered, piece),
              rename(piece),
            ]),
          ),
        })),
      }
    }),
  }
}

/** Writes the models of a collection, named as the game reads them, and the bare soldier for the first. */
export const writeCollection = (collection: Delivered, root: string, pieces = PIECES, soldier?: string) => {
  const source = load(join(root, collection.source))

  playerBlue(source, isPlayerPatch)
  writePieces(join(pieces, `${collection.id}.glb`), source, (piece) => pieceId(piece))
  if (soldier) writeSoldier(soldier, source)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error("Missing the unzipped wardrobe folder")

  const root = resolve(process.argv[2])
  const delivery = readDelivery(root)

  mkdirSync(PIECES, { recursive: true })

  const collections = delivery.collections.map((collection, at) => {
    writeCollection(collection, root, PIECES, at === 0 ? join(MODELS, "player-soldier.glb") : undefined)
    const { id, name, category, pieces, outfits } = collection

    return { id, name, category, pieces, outfits }
  })

  writeFileSync(CATALOGUE, `${JSON.stringify({ slots: delivery.slots, collections }, null, 2)}\n`)
  console.log(`${collections.length} collections, ` + `${collections.reduce((n, c) => n + c.pieces.length, 0)} pieces`)
}
