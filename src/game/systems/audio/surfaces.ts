/* What the ground or a wall is made of, for steps and impacts. */
import type { Material } from '../../data/sounds.ts'
import type { World } from '../../world/world.ts'

/** Collider kinds that are not plain stone. */
const KIND_MATERIALS: Readonly<Record<string, Material>> = {
  crate: 'wood',
  furniture: 'wood',
  sleeper: 'wood',
  door: 'wood',
  weak: 'wood',
  debris: 'wood',
  leaves: 'grass',
  earth: 'dirt',
  rubble: 'stone',
  barrel: 'metal',
  car: 'metal',
  locomotive: 'metal',
  rail: 'metal',
  lamp: 'metal',
  'traffic-light': 'metal',
  floodlight: 'metal',
  launcher: 'metal',
  'train-door': 'metal',
  window: 'glass',
}

const BIOME_GROUND: Readonly<Record<string, Material>> = {
  city: 'stone',
  forest: 'grass',
  plain: 'grass',
  snow: 'snow',
  desert: 'sand',
  coast: 'sand',
  island: 'sand',
}

/** Metres under the feet a support is looked for. */
const REACH = 0.6

export function materialOfKind(kind: string): Material {
  return KIND_MATERIALS[kind] ?? 'stone'
}

/** Material of the open ground at `(x, z)`. */
export function groundAt(world: World, x: number, z: number): Material {
  const layout = world.layout
  if (!layout) return 'stone'
  const height = world.heightAt(x, z)
  const { water, sea } = layout
  const inLake =
    water &&
    x >= water.minx &&
    x <= water.maxx &&
    z >= water.minz &&
    z <= water.maxz &&
    height < water.level
  if (inLake || (sea !== null && height < sea)) return 'water'
  const onRoad = layout.roads.some(
    (road) => Math.abs(road.x - x) < 4 && Math.abs(road.z - z) < 4,
  )
  if (onRoad) return 'stone'
  return BIOME_GROUND[layout.biome.id] ?? 'dirt'
}

/** Material under the feet: a floor or object if one is there, else ground. */
export function materialUnder(
  world: World,
  { x, z }: { x: number; z: number },
  feetY: number,
): Material {
  const hit = world.rayWorld(x, feetY + 0.2, z, 0, -1, 0, REACH)
  const collider = hit?.col
  if (collider) {
    // Floors inside a building are boards.
    if (collider.kind === 'slab' && collider.structureId) return 'wood'
    return materialOfKind(collider.kind)
  }
  return groundAt(world, x, z)
}
