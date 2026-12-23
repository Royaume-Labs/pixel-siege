import {
  DEFAULT_SPAWN,
  TILE_SIZE,
  WORLD_HALF_EXTENT,
} from './world-constants.ts'
import type { ColliderData } from './collision/collider.ts'
import { CELL_SIZE } from './scenario/roads.ts'

/**
 * Logical minimap data of a generated world: a frozen, plain-data snapshot
 * projected exactly like the legacy `prerenderMinimap` canvas (128 × 128 over
 * `[-HALF, HALF]`). It contains no canvas, no DOM object, no React element,
 * no Three.js object and no gameplay entity; the future minimap UI and
 * renderer draw from it.
 */

/** Fields of a collider the minimap reads. */
export type MinimapCollider = Pick<
  ColliderData,
  'alive' | 'kind' | 'map' | 'minx' | 'maxx' | 'minz' | 'maxz'
> & { structureId?: string | null }

export type MinimapGroup = 'wall' | 'roof' | 'prop'

export interface MinimapPoint {
  x: number
  y: number
}

export interface MinimapRect extends MinimapPoint {
  width: number
  height: number
}

export interface MinimapFootprint extends MinimapRect {
  kind: string
  group: MinimapGroup
  color: string
  structureId: string | null
}

export interface MinimapData {
  size: number
  halfExtent: number
  background: string
  road: Readonly<{
    color: string | null
    tiles: number
    worldWidth: number
    minimapWidth: number
    segments: readonly Readonly<MinimapRect>[]
  }>
  plaza: Readonly<
    MinimapRect & { color: string | null; worldSize: number }
  > | null
  footprints: readonly Readonly<MinimapFootprint>[]
  spawn: Readonly<MinimapPoint>
  keyLocations: readonly Readonly<MinimapPoint & { id: string }>[]
  chestSpots: readonly Readonly<MinimapPoint & { inside: boolean }>[]
  enemySpawnCandidates: readonly Readonly<MinimapPoint>[]
}

export interface MinimapSource {
  colliders?: readonly MinimapCollider[]
  theme?: { road?: string } | null
  spawn?: { x: number; z: number }
  enemySpawnCandidates?: readonly { x: number; z: number }[]
  chestSpots?: readonly { x: number; z: number; inside?: boolean }[]
  keyLocations?: readonly { id: string; x: number; z: number }[]
  /** Road cells of a scenario world, absent on the legacy cross road. */
  roads?: readonly { x: number; z: number }[] | null
  halfExtent?: number
}

/** Side of the legacy minimap canvas, in pixels. */
export const MINIMAP_SIZE = 128

/** Background colour of the legacy minimap (`prerenderMinimap`). */
export const MINIMAP_BACKGROUND = '#151226'

/** Legacy road cross width, in tiles (`5 * T` in `prerenderMinimap`). */
export const MINIMAP_ROAD_TILES = 5

/** Legacy central plaza plane size, in world units (`PlaneGeometry(16, 16)`). */
export const MINIMAP_PLAZA_SIZE = 16

/** Minimum visible footprint size on the minimap, in pixels (`Math.max(1, …)`). */
export const MINIMAP_MIN_FOOTPRINT_PX = 1

/** Footprint colour groups and their legacy colours. */
export const MINIMAP_COLORS = Object.freeze({
  wall: '#a9a2c9',
  roof: '#5a5580',
  prop: '#7d76a0',
})

/**
 * Legacy `w2m(v)`: project a world coordinate on X or Z to minimap pixels.
 *
 * @param value World coordinate in `[-WORLD_HALF_EXTENT, WORLD_HALF_EXTENT]`.
 * @returns Pixel coordinate in `[0, MINIMAP_SIZE]`.
 */
export function worldToMinimap(
  value: number,
  halfExtent = WORLD_HALF_EXTENT,
): number {
  return ((value + halfExtent) / (halfExtent * 2)) * MINIMAP_SIZE
}

/**
 * Project a world length (collider width, road width) to minimap pixels.
 */
export function minimapLength(
  length: number,
  halfExtent = WORLD_HALF_EXTENT,
): number {
  return (length / (halfExtent * 2)) * MINIMAP_SIZE
}

function footprintGroup(kind: string): MinimapGroup {
  if (kind === 'wall') return 'wall'
  if (kind === 'roof') return 'roof'
  return 'prop'
}

function freezePoint(x: number, z: number, halfExtent: number | undefined) {
  return Object.freeze({
    x: worldToMinimap(x, halfExtent),
    y: worldToMinimap(z, halfExtent),
  })
}

/**
 * Build the frozen minimap snapshot of a generated world.
 *
 * Visible footprints are every collider that is alive, mapped (`map: true`)
 * and not a `border`: border colliders, dead colliders and `map: false`
 * props are excluded, like the legacy `prerenderMinimap`. Each footprint is
 * projected with `w2m` and clamped to a 1 px minimum on both axes. Markers
 * (player spawn, key locations, chest spots, enemy spawn candidates) are
 * projected too and carry no gameplay state.
 *
 * @returns Frozen minimap snapshot.
 */
export function createMinimapData({
  colliders = [],
  theme = null,
  spawn = DEFAULT_SPAWN,
  enemySpawnCandidates = [],
  chestSpots = [],
  keyLocations = [],
  roads = null,
  halfExtent = WORLD_HALF_EXTENT,
}: MinimapSource = {}): Readonly<MinimapData> {
  const project = (value: number) => worldToMinimap(value, halfExtent)
  const scale = (length: number) => minimapLength(length, halfExtent)
  const roadColor = theme?.road ?? null
  const roadWidthWorld = MINIMAP_ROAD_TILES * TILE_SIZE
  const roadWidth = scale(roadWidthWorld)
  const centre = MINIMAP_SIZE / 2
  const plazaSize = scale(MINIMAP_PLAZA_SIZE)

  const cells = roads?.map((piece) =>
    Object.freeze({
      x: project(piece.x - CELL_SIZE / 2),
      y: project(piece.z - CELL_SIZE / 2),
      width: scale(CELL_SIZE),
      height: scale(CELL_SIZE),
    }),
  )

  const road = Object.freeze({
    color: roadColor,
    tiles: MINIMAP_ROAD_TILES,
    worldWidth: roadWidthWorld,
    minimapWidth: roadWidth,
    segments: Object.freeze(
      cells ?? [
        Object.freeze({
          x: 0,
          y: centre - roadWidth / 2,
          width: MINIMAP_SIZE,
          height: roadWidth,
        }),
        Object.freeze({
          x: centre - roadWidth / 2,
          y: 0,
          width: roadWidth,
          height: MINIMAP_SIZE,
        }),
      ],
    ),
  })

  // A scenario world has its own road network and no central plaza.
  const plaza = roads
    ? null
    : Object.freeze({
        color: roadColor,
        worldSize: MINIMAP_PLAZA_SIZE,
        x: centre - plazaSize / 2,
        y: centre - plazaSize / 2,
        width: plazaSize,
        height: plazaSize,
      })

  const footprints: Readonly<MinimapFootprint>[] = []
  for (const collider of colliders) {
    if (!collider.alive) continue
    if (collider.kind === 'border') continue
    if (!collider.map) continue
    const x = project(collider.minx)
    const y = project(collider.minz)
    const width = Math.max(MINIMAP_MIN_FOOTPRINT_PX, project(collider.maxx) - x)
    const height = Math.max(
      MINIMAP_MIN_FOOTPRINT_PX,
      project(collider.maxz) - y,
    )
    const group = footprintGroup(collider.kind)
    footprints.push(
      Object.freeze({
        kind: collider.kind,
        group,
        color: MINIMAP_COLORS[group],
        structureId: collider.structureId ?? null,
        x,
        y,
        width,
        height,
      }),
    )
  }

  return Object.freeze({
    size: MINIMAP_SIZE,
    halfExtent,
    background: MINIMAP_BACKGROUND,
    road,
    plaza,
    footprints: Object.freeze(footprints),
    spawn: freezePoint(spawn.x, spawn.z, halfExtent),
    keyLocations: Object.freeze(
      keyLocations.map((location) =>
        Object.freeze({
          id: location.id,
          ...freezePoint(location.x, location.z, halfExtent),
        }),
      ),
    ),
    chestSpots: Object.freeze(
      chestSpots.map((spot) =>
        Object.freeze({
          ...freezePoint(spot.x, spot.z, halfExtent),
          inside: spot.inside === true,
        }),
      ),
    ),
    enemySpawnCandidates: Object.freeze(
      enemySpawnCandidates.map((point) =>
        freezePoint(point.x, point.z, halfExtent),
      ),
    ),
  })
}
