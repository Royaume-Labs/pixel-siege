/* What the minimap of the HUD draws: the walls around a position. */
import type { HudMapPoint, HudSurroundings, HudWholeMap, MapRect } from "@/shared/types/hud"
import type { World } from "@/game/world/world"

const MAP_SIZE_PX = 128
/** Metres from the player to an edge of the minimap. */
const RADIUS = 48
/** Lower boxes, furniture and props, are left out. */
const WALL_HEIGHT = 2

/** Positions within the minimap, in its own space. */
export const minimapPoints = <
  T extends {
    x: number
    z: number
  },
>(
  points: readonly T[],
  {
    x,
    z,
  }: {
    x: number
    z: number
  },
) => {
  const scale = MAP_SIZE_PX / (RADIUS * 2)
  return points
    .filter((p) => Math.abs(p.x - x) < RADIUS && Math.abs(p.z - z) < RADIUS)
    .map((point) => ({ point, x: Math.round((point.x - x + RADIUS) * scale), y: Math.round((point.z - z + RADIUS) * scale) }))
}

export const minimapAround = (
  world: Pick<World, "colliders">,
  {
    x,
    z,
  }: {
    x: number
    z: number
  },
): HudSurroundings => {
  const scale = MAP_SIZE_PX / (RADIUS * 2)
  const rect = (minx: number, maxx: number, minz: number, maxz: number): MapRect => ({
    x: Math.round((minx - x + RADIUS) * scale),
    y: Math.round((minz - z + RADIUS) * scale),
    width: Math.max(1, Math.round((maxx - minx) * scale)),
    height: Math.max(1, Math.round((maxz - minz) * scale)),
  })
  const near = (minx: number, maxx: number, minz: number, maxz: number) => maxx > x - RADIUS && minx < x + RADIUS && maxz > z - RADIUS && minz < z + RADIUS

  const walls: MapRect[] = []

  for (const c of world.colliders) {
    if (c.maxy - c.miny < WALL_HEIGHT) continue

    if (near(c.minx, c.maxx, c.minz, c.maxz)) {
      walls.push(rect(c.minx, c.maxx, c.minz, c.maxz))
    }
  }

  return { walls }
}

/** Side of the whole map, in its own space. */
export const WHOLE_MAP_SIZE = 256

/** The walls of the whole map, in the space of the big map; they do not move in a run. */
const wholeWalls = new WeakMap<object, MapRect[]>()

/** Everything the big map shows: the walls once, and where the run stands. */
export const wholeMap = (
  world: Pick<World, "colliders" | "halfExtent">,
  player: {
    x: number
    z: number
  },
  heading: number,
  others: readonly {
    x: number
    z: number
  }[],
  enemies: readonly {
    kind: string
    x: number
    z: number
  }[],
  chests: readonly {
    x: number
    z: number
    content: string
  }[],
): HudWholeMap => {
  let walls = wholeWalls.get(world.colliders)

  if (!walls) {
    const extent = world.halfExtent * 2
    const scale = WHOLE_MAP_SIZE / extent
    const place = (minx: number, maxx: number, minz: number, maxz: number): MapRect => ({
      x: Math.round((minx + world.halfExtent) * scale),
      y: Math.round((minz + world.halfExtent) * scale),
      width: Math.max(1, Math.round((maxx - minx) * scale)),
      height: Math.max(1, Math.round((maxz - minz) * scale)),
    })

    walls = []

    for (const c of world.colliders) {
      if (c.maxy - c.miny < WALL_HEIGHT) continue

      walls.push(place(c.minx, c.maxx, c.minz, c.maxz))
    }

    wholeWalls.set(world.colliders, walls)
  }

  const dot = ({ x, z }: { x: number; z: number }): HudMapPoint => ({
    x: Math.round(((x + world.halfExtent) / (world.halfExtent * 2)) * WHOLE_MAP_SIZE),
    y: Math.round(((z + world.halfExtent) / (world.halfExtent * 2)) * WHOLE_MAP_SIZE),
  })

  return {
    walls,
    player: { ...dot(player), heading },
    players: others.map(dot),
    enemies: enemies.map((enemy) => ({ ...dot(enemy), type: enemy.kind })),
    chests: chests.map((chest) => ({ ...dot(chest), content: chest.content === "weapon" ? "weapon" : "supply" })),
  }
}
