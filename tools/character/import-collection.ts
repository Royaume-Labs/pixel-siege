/*
 * Adds one collection to the wardrobe from its single glTF export: the file
 * of its pieces, and its entry of the catalogue. For a collection made after
 * the delivery, which `import-wardrobe.ts` needs whole.
 *
 *   node tools/character/import-collection.ts <collection.json>
 *
 * The JSON says the collection (its id, its name, its category), where its
 * export is, which of its pieces carry the colour of the player, its pieces
 * with their French names, and its outfits. The ids are the game's, and name
 * the groups of the export: `<collection>_<slot>_<nn>__<bone>`.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { load } from "../shared/glb-merge.ts"
import { playerBlue } from "../shared/player-blue.ts"
import { piecesOf, writePieces } from "../shared/wardrobe-pieces.ts"

const PIECES = "public/assets/models/wardrobe"
const CATALOGUE = "src/game/data/wardrobe-catalogue.json"

export interface Collection {
  id: string
  /** Display name (French). */
  name: string
  category: string
  /** The glTF export, relative to the repository. */
  source: string
  /** Ids of the pieces drawn on the red of the deliveries, to wear the blue of the player. */
  patches: string[]
  pieces: {
    id: string
    slot: string
    name: string
  }[]
  outfits: {
    number: number
    name: string
    pieces: Record<string, string>
  }[]
}

/** Writes the pieces of a collection whose ids are the game's, and its entry of the catalogue. */
export const importCollection = (collection: Collection, exportPath: string, pieces = PIECES, catalogue = CATALOGUE) => {
  const source = load(exportPath)
  const patches = new Set(collection.patches)

  playerBlue(source, (name) => patches.has(name.split("__")[0]!))

  // Every piece of the JSON is drawn, every piece drawn is in the JSON.
  const drawn = new Set(piecesOf(source.gltf).map(({ name }) => name.split("__")[0]))
  const told = new Set(collection.pieces.map(({ id }) => id))

  for (const id of told) {
    if (!drawn.has(id)) throw new Error(`${id} is not drawn in ${exportPath}`)
  }

  for (const id of drawn) {
    if (!told.has(id)) throw new Error(`${id} is drawn but not in the JSON`)
  }

  writePieces(join(pieces, `${collection.id}.glb`), source)

  const before = JSON.parse(readFileSync(catalogue, "utf8")) as {
    slots: string[]
    collections: unknown[]
  }
  const others = before.collections.filter((entry) => (entry as { id: string }).id !== collection.id)

  const { id, name, category, pieces: list, outfits } = collection
  const entry = { id, name, category, pieces: list, outfits }

  writeFileSync(
    catalogue,
    `${JSON.stringify(
      {
        ...before,
        collections: [...others, entry],
      },
      null,
      2,
    )}\n`,
  )
  return entry
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error("Missing the collection JSON")

  const collection = JSON.parse(readFileSync(process.argv[2], "utf8")) as Collection
  const entry = importCollection(collection, collection.source)

  console.log(`${entry.id}: ${entry.pieces.length} pieces, ${entry.outfits.length} outfits`)
}
