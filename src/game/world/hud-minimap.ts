/* What the minimap of the HUD draws: roads and walls around a position. */
import type { HudSurroundings, MapRect } from '../../shared/types/hud.ts'
import { CELL_SIZE } from './scenario/roads.ts'
import type { World } from './world.ts'

const MAP_SIZE_PX = 128
/** Metres from the player to an edge of the minimap. */
const RADIUS = 48
/** Lower boxes, furniture and props, are left out. */
const WALL_HEIGHT = 2

/** Positions within the minimap, in its own space. */
export function minimapPoints<T extends { x: number; z: number }>(
  points: readonly T[],
  { x, z }: { x: number; z: number },
) {
  const scale = MAP_SIZE_PX / (RADIUS * 2)
  return points
    .filter((p) => Math.abs(p.x - x) < RADIUS && Math.abs(p.z - z) < RADIUS)
    .map((point) => ({
      point,
      x: Math.round((point.x - x + RADIUS) * scale),
      y: Math.round((point.z - z + RADIUS) * scale),
    }))
}

export function minimapAround(
  world: Pick<World, 'colliders' | 'layout'>,
  { x, z }: { x: number; z: number },
): HudSurroundings {
  const scale = MAP_SIZE_PX / (RADIUS * 2)
  const rect = (
    minx: number,
    maxx: number,
    minz: number,
    maxz: number,
  ): MapRect => ({
    x: Math.round((minx - x + RADIUS) * scale),
    y: Math.round((minz - z + RADIUS) * scale),
    width: Math.max(1, Math.round((maxx - minx) * scale)),
    height: Math.max(1, Math.round((maxz - minz) * scale)),
  })
  const near = (minx: number, maxx: number, minz: number, maxz: number) =>
    maxx > x - RADIUS &&
    minx < x + RADIUS &&
    maxz > z - RADIUS &&
    minz < z + RADIUS

  const walls: MapRect[] = []
  for (const c of world.colliders) {
    if (!c.map || c.maxy - c.miny < WALL_HEIGHT) continue
    if (near(c.minx, c.maxx, c.minz, c.maxz)) {
      walls.push(rect(c.minx, c.maxx, c.minz, c.maxz))
    }
  }
  const roads: MapRect[] = []
  const half = CELL_SIZE / 2
  for (const road of world.layout?.roads ?? []) {
    const box = [
      road.x - half,
      road.x + half,
      road.z - half,
      road.z + half,
    ] as const
    if (near(...box)) roads.push(rect(...box))
  }
  return { walls, roads }
}

/** Roads and walls of the whole map, in metres, `y` being the world's `z`. */
export function mapPlan(
  world: Pick<World, 'colliders' | 'layout'>,
): HudSurroundings {
  const half = CELL_SIZE / 2
  return {
    roads: (world.layout?.roads ?? []).map((road) => ({
      x: road.x - half,
      y: road.z - half,
      width: CELL_SIZE,
      height: CELL_SIZE,
    })),
    walls: world.colliders
      .filter((c) => c.map && c.maxy - c.miny >= WALL_HEIGHT)
      .map((c) => ({
        x: c.minx,
        y: c.minz,
        width: c.maxx - c.minx,
        height: c.maxz - c.minz,
      })),
  }
}
