/*
 * Adds one collection to the wardrobe from its single glTF export: the file
 * of its pieces, and its entry of the catalogue. For a collection made after
 * the delivery, which `import-wardrobe.ts` needs whole.
 *
 *   node tools/character/import-collection.ts <collection.json>
 *
 * The JSON says the collection (its id, its file, its name, its category),
 * where its export is, which of its pieces carry the colour of the player,
 * its pieces with their French names, and its outfits.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { load } from '../shared/glb-merge.ts'
import { playerBlue } from '../shared/player-blue.ts'
import { piecesOf, writePieces } from '../shared/wardrobe-pieces.ts'

const PIECES = 'public/assets/models/wardrobe'
const CATALOGUE = 'src/game/data/wardrobe-catalogue.json'

interface Piece {
  id: string
  slot: string
  /** Display name (French). */
  name: string
}

/** What one collection comes with, beside its export. */
interface Collection {
  id: string
  /** Name of the model, in English. */
  file: string
  /** Display name (French). */
  name: string
  category: string
  /** The glTF export, relative to the repository. */
  export: string
  /** Ids of the pieces drawn on the red of the deliveries, to wear the blue of the player. */
  patches: string[]
  pieces: Piece[]
  outfits: {
    number: number
    name: string
    pieces: Record<string, string>
  }[]
}

const file = process.argv[2]

if (!file) throw new Error('Missing the collection JSON')

const collection = JSON.parse(readFileSync(file, 'utf8')) as Collection
const source = load(collection.export)
const patches = new Set(collection.patches)

playerBlue(source, (name) => patches.has(name.split('__')[0]!))

// Every piece of the JSON is drawn, every piece drawn is in the JSON.
const drawn = new Set(piecesOf(source.gltf).map(({ name }) => name.split('__')[0]))
const told = new Set(collection.pieces.map(({ id }) => id))

for (const id of told) {
  if (!drawn.has(id)) throw new Error(`${id} is not drawn in ${collection.export}`)
}
for (const id of drawn) {
  if (!told.has(id)) throw new Error(`${id} is drawn but not in ${file}`)
}

writePieces(join(PIECES, `${collection.file}.glb`), source)

const catalogue = JSON.parse(readFileSync(CATALOGUE, 'utf8')) as {
  slots: string[]
  collections: unknown[]
}
const others = catalogue.collections.filter((entry) => (entry as { id: string }).id !== collection.id)
const entry = {
  id: collection.id,
  file: collection.file,
  name: collection.name,
  category: collection.category,
  pieces: collection.pieces,
  outfits: collection.outfits,
}

writeFileSync(
  CATALOGUE,
  `${JSON.stringify(
    {
      ...catalogue,
      collections: [...others, entry],
    },
    null,
    2,
  )}\n`,
)
console.log(`${collection.id}: ${entry.pieces.length} pieces, ${entry.outfits.length} outfits`)
