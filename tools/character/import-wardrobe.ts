/*
 * Turns the wardrobe of the owner into the models of the game: the bare
 * soldier with its clips, one file of pieces per collection, and the catalogue.
 *
 *   node tools/character/import-wardrobe.ts <unzipped wardrobe folder>
 *
 * The exports draw one mesh per cube. They are merged here into one mesh per
 * bone and per piece, so that a soldier costs a few draw calls.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  append,
  decode,
  emptyShape,
  Glb,
  KINDS,
  kindOf,
  load,
  read,
  type Gltf,
  type Node,
} from '../shared/glb-merge.ts'

import { playerBlue } from '../shared/player-blue.ts'

/** File of each collection of the delivery: file names are in English. */
const FILES: Readonly<Record<string, string>> = {
  royaume: 'kingdom',
  gendarmerie: 'gendarmerie',
  bots: 'bots',
  chevaliers: 'knights',
  romains: 'romans',
  samourais: 'samurai',
  pirates: 'pirates',
  alchimistes: 'alchemists',
  mecaniciens: 'mechanics',
  explorateurs: 'explorers',
  survivants: 'survivors',
  cultes: 'cults',
  gardiens: 'guardians',
  elementaires: 'elementals',
  esprits: 'spirits',
  steampunk: 'steampunk',
  cyberpunk: 'cyberpunk',
  biomecaniques: 'biomechanics',
  saisonniers: 'seasonal',
  rainette: 'rainette',
}

const MODELS = 'public/assets/models/character'
const PIECES = 'public/assets/models/wardrobe'
const CATALOGUE = 'src/game/data/wardrobe-catalogue.json'
/** Capes, tabards and banners that carry a crest on red. */
const CRESTS = ['dos_10', 'ch_haut_01', 'ch_dos_01', 'ch_dos_02', 'sa_dos_03']
/** Red that says something else: the medical cross, the flags, a blood group. */
const KEEP_RED = [
  'ecusson_05',
  'gn_ecusson_01',
  'gn_ecusson_04',
  'gn_ecusson_10',
]
/** Names that said the colour the patch no longer has. */
const RENAMED: Readonly<Record<string, string>> = {
  ecusson_01: 'Couronne bleue',
  sa_ecusson_01: 'Mon bleu',
}

function isPlayerPatch(name: string) {
  const [piece = '', bone] = name.split('__')
  if (!bone || KEEP_RED.includes(piece)) return false
  return piece.includes('ecusson') || CRESTS.includes(piece)
}

/** Names of the piece groups, and the cubes under each. */
function piecesOf(gltf: Gltf) {
  return gltf.nodes.filter(({ name }) => name.includes('__'))
}

function writePieces(path: string, source: ReturnType<typeof load>) {
  const { gltf, data } = source
  const glb = new Glb()
  const nodes: Node[] = []
  for (const group of piecesOf(gltf)) {
    const shapes = KINDS.map(emptyShape)
    for (const child of group.children ?? []) {
      const cube = gltf.nodes[child]!
      if (cube.mesh === undefined) {
        throw new Error(`${group.name}: nested group ${cube.name}`)
      }
      append(shapes[kindOf(cube.name)]!, gltf, data, cube)
    }
    const mesh = glb.mesh(group.name, shapes)
    if (mesh !== null) nodes.push({ name: group.name, mesh })
  }
  glb.write(path, {
    nodes,
    roots: nodes.map((_, i) => i),
    image: decode(gltf.images[0]!.uri),
    sampler: gltf.samplers[0],
  })
}

/** The skeleton with the cubes of the body alone, and every clip. */
function writeSoldier(path: string, source: ReturnType<typeof load>) {
  const { gltf, data } = source
  const glb = new Glb()
  const nodes: Node[] = []
  const kept = new Map<number, number>()
  const keep = (index: number): number => {
    const node = gltf.nodes[index]!
    const copy: Node = { ...node, children: [] }
    const at = nodes.push(copy) - 1
    kept.set(index, at)
    const body = emptyShape()
    for (const child of node.children ?? []) {
      const next = gltf.nodes[child]!
      if (next.name.includes('__')) continue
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
          time = glb.accessor(read(gltf, data, input), 'SCALAR', false, true)
          times.set(input, time)
        }
        return {
          input: time,
          output: glb.accessor(
            read(gltf, data, output),
            gltf.accessors[output]!.type,
          ),
          interpolation,
        }
      }),
      channels: channels.map(({ sampler, target }) => ({
        sampler,
        target: { ...target, node: kept.get(target.node)! },
      })),
    }
  })
  glb.write(path, {
    nodes,
    roots,
    image: decode(gltf.images[0]!.uri),
    sampler: gltf.samplers[0],
    animations,
  })
}

interface Delivery {
  emplacements: string[]
  collections: {
    id: string
    nom: string
    categorie: string
    vestiaire: string
    catalogue: string
    tenues: { num: number; nom: string; pieces: Record<string, string> }[]
  }[]
}

const root = process.argv[2]
if (!root) throw new Error('Missing the unzipped wardrobe folder')
const delivery = JSON.parse(
  readFileSync(join(root, 'collections.json'), 'utf8'),
) as Delivery
// The accented names are only in the readable list.
const names = new Map(
  [
    ...readFileSync(join(root, 'COLLECTIONS.txt'), 'utf8').matchAll(
      /(\w+_\d\d) \(((?:[^()]|\([^()]*\))*)\)/g,
    ),
  ].map((match) => [match[1]!, match[2]!]),
)

mkdirSync(PIECES, { recursive: true })
const collections = delivery.collections.map((collection, at) => {
  const file = FILES[collection.id]
  if (!file) throw new Error(`Unknown collection: ${collection.id}`)
  const source = load(join(root, collection.vestiaire))
  playerBlue(source, isPlayerPatch)
  writePieces(join(PIECES, `${file}.glb`), source)
  if (at === 0) writeSoldier(join(MODELS, 'player-soldier.glb'), source)
  const { pieces } = JSON.parse(
    readFileSync(join(root, collection.catalogue), 'utf8'),
  ) as { pieces: { id: string; emplacement: string }[] }
  return {
    id: collection.id,
    file,
    name: collection.nom,
    category: collection.categorie,
    pieces: pieces.map(({ id, emplacement }) => {
      const name = RENAMED[id] ?? names.get(id)
      if (!name) throw new Error(`${id} has no name in COLLECTIONS.txt`)
      return { id, slot: emplacement, name }
    }),
    outfits: collection.tenues.map(({ num, nom, pieces: worn }) => ({
      number: num,
      name: nom,
      pieces: worn,
    })),
  }
})
writeFileSync(
  CATALOGUE,
  `${JSON.stringify({ slots: delivery.emplacements, collections }, null, 2)}\n`,
)
console.log(
  `${collections.length} collections, ` +
    `${collections.reduce((n, c) => n + c.pieces.length, 0)} pieces`,
)
