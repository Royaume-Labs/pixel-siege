/*
 * Wire format of a generated map: a JSON header, then the relief as
 * delta-coded 16-bit heights. The server encodes, the client decodes.
 */
import { Collider, type ColliderData } from './collision/collider.ts'
import { Terrain } from './scenario/terrain.ts'
import type { GeneratedStructure, WorldLayout } from './scenario/types.ts'
import type { WorldGeneration } from './world.ts'

/** Height steps per metre: 2 mm, within the ±65 m of a 16-bit integer. */
const HEIGHT_SCALE = 500
/** Collider bounds are rounded to a tenth of a millimetre. */
const BOUND_SCALE = 10_000

type StructureRow = [
  id: string,
  definitionId: string,
  category: GeneratedStructure['category'],
  metadata: Readonly<Record<string, unknown>>,
  colliders: number[],
]

type ColliderRow = [
  bounds: number[],
  /** Fields that differ from the `Collider` defaults. */
  extra: Partial<ColliderData>,
]

type Header = Omit<WorldGeneration, 'structures' | 'colliders' | 'layout'> & {
  structures: StructureRow[]
  colliders: ColliderRow[]
  layout: Omit<WorldLayout, 'terrain'>
}

const DEFAULT_COLLIDER = new Collider({
  minx: 0,
  maxx: 0,
  miny: 0,
  maxy: 0,
  minz: 0,
  maxz: 0,
})
const BOUNDS = ['minx', 'maxx', 'miny', 'maxy', 'minz', 'maxz'] as const

const round = (value: number) => Math.round(value * BOUND_SCALE) / BOUND_SCALE

function colliderRow(collider: Collider): ColliderRow {
  const extra = Object.fromEntries(
    Object.entries(collider).filter(
      ([key, value]) =>
        !(BOUNDS as readonly string[]).includes(key) &&
        value !== DEFAULT_COLLIDER[key as keyof ColliderData],
    ),
  )
  return [BOUNDS.map((key) => round(collider[key])), extra]
}

export function encodeMap(generation: WorldGeneration): Uint8Array {
  const { structures, colliders, layout } = generation
  if (!layout) throw new TypeError('Only scenario maps can be encoded')
  const { terrain, ...rest } = layout
  const index = new Map(colliders.map((collider, i) => [collider, i]))
  const header: Header = {
    ...generation,
    layout: rest,
    colliders: colliders.map(colliderRow),
    structures: structures.map((structure) => [
      structure.id,
      structure.definitionId,
      structure.category,
      structure.metadata,
      structure.colliders.map((collider) => index.get(collider)!),
    ]),
  }
  const json = new TextEncoder().encode(JSON.stringify(header))
  // The heights start on a 4-byte boundary; JSON ignores the padding spaces.
  const length = Math.ceil(json.length / 4) * 4
  const bytes = new Uint8Array(4 + length + terrain.heights.length * 2)
  new DataView(bytes.buffer).setUint32(0, length, true)
  bytes.fill(32, 4, 4 + length)
  bytes.set(json, 4)

  const deltas = new Int16Array(bytes.buffer, 4 + length)
  let previous = 0
  terrain.heights.forEach((height, i) => {
    const quantized = Math.round(height * HEIGHT_SCALE)
    deltas[i] = quantized - previous
    previous = quantized
  })
  return bytes
}

export function decodeMap(buffer: ArrayBuffer): WorldGeneration {
  const length = new DataView(buffer).getUint32(0, true)
  const header = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 4, length)),
  ) as Header

  const deltas = new Int16Array(buffer, 4 + length)
  const heights = new Float32Array(deltas.length)
  const sum = new Int16Array(1)
  for (let i = 0; i < deltas.length; i++) {
    sum[0] += deltas[i]
    heights[i] = sum[0] / HEIGHT_SCALE
  }

  const colliders = header.colliders.map(([bounds, extra]) => {
    const [minx, maxx, miny, maxy, minz, maxz] = bounds
    return new Collider({ ...extra, minx, maxx, miny, maxy, minz, maxz })
  })
  const structures = header.structures.map(
    ([id, definitionId, category, metadata, own]) => ({
      id,
      definitionId,
      category,
      metadata,
      colliders: own.map((i) => colliders[i]),
      dispose() {},
    }),
  )
  return {
    ...header,
    colliders,
    structures,
    layout: { ...header.layout, terrain: new Terrain(heights) },
  }
}
