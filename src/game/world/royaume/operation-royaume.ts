/*
 * Operation Royaume as the game holds it: the map of the owner's project with
 * its boxes as colliders, its places, its king, the gate of the kingdom and
 * the ground a body may be set down on.
 */
import { Collider } from "@/game/world/collision/collider"
import type { MapDefinition, MapTerrain } from "@/game/world/map-definition"
import { chestStyleAt } from "@/game/world/royaume/chests"
import { CASTLE, GATE, MAP_ID, MAP_VERSION, SPAWN } from "@/game/world/royaume/config"
import { DirectionField } from "@/game/world/royaume/direction-field"
import { isWalkable, kindAt } from "@/game/world/royaume/grid"
import type { Fixtures } from "@/game/world/royaume/fixtures"
import { OperationRoyaumeMap } from "@/game/world/royaume/royaume-map"
import { zoneAt } from "@/game/world/royaume/zones"
import type { Point } from "@/game/world/world-constants"

/** On the market road, north of the gate and clear of its towers: where a player whose save no longer fits the map is set back on their feet. */
const RESUME_INSIDE: Readonly<Point> = Object.freeze({ x: GATE.x, z: 270 })

/** The throne at the end of the nave, facing the great door of the castle: south. */
const THRONE: Readonly<Point> = Object.freeze({ x: 28, z: -347.5 })
/** The nave from the great door to the throne: the liberation of the kingdom backs the camera down it, and climbs only past the door. */
const NAVE = Object.freeze({ length: Math.abs(THRONE.z - CASTLE.z), to: Object.freeze({ x: 0, z: 1 }) })

/** The king sleeps at the end of the nave, his back to the throne, facing the great door; his seat `rise` over the floor of the hall. */
const BOSS = Object.freeze({ throne: THRONE, rise: 2, hall: NAVE })

const source = new OperationRoyaumeMap()
/** The doors, gates and panes of the map, as the view of it reads them too. */
export const royaumeFixtures: Fixtures = source.fixtures

/** The ways through the map for the zombies that cannot see their player, measured from the boxes of the map the first time one asks. */
let ways: DirectionField | null = null
const directions = () => (ways ??= new DirectionField({ colliders: source.generate("").colliders, gates: royaumeFixtures.gates, doors: royaumeFixtures.doors }))

/** A body is set down where the map is a floor, and where no gate stands shut over it. */
const walkableAt = (x: number, z: number) =>
  isWalkable(kindAt(x, z)) && !royaumeFixtures.gates.some(({ box }) => box.alive && x > box.minx && x < box.maxx && z > box.minz && z < box.maxz)

/** Builds the map ahead of the first run: a map that cannot be built is told before a run starts. */
const load = () => {
  void source.generate("")
  // The passages around the arrival measured while the page loads: the first zombie that asks for a way finds them ready.
  directions().prepare({ x: SPAWN.x, z: SPAWN.z })
}

/** The map for a seed: always the same one, the seed only names it. */
const generate: MapDefinition["generate"] = (seed) => {
  const made = source.generate(seed)
  const terrain: MapTerrain = { halfExtent: made.terrain.halfExtent, heightAt: made.terrain.heightAt, walkableAt }

  return {
    seedStr: made.seedStr,
    colliders: made.colliders.map((box) => new Collider(box)),
    spawn: made.spawn,
    terrain,
  }
}

export const operationRoyaume: MapDefinition = Object.freeze({
  id: MAP_ID,
  version: MAP_VERSION,
  load,
  generate,
  boss: BOSS,
  resumeInside: RESUME_INSIDE,
  // The red night is the map's: the cycle of the day is left aside.
  sky: Object.freeze({ kind: "fixed" }),
  zoneAt,
  chestStyleAt,
  fixtures: royaumeFixtures,
  directionAt: (x: number, z: number, target: Readonly<Point>, out: Point) => directions().directionAt(x, z, target, out),
  reaches: (x: number, z: number, target: Readonly<Point>) => directions().reaches(x, z, target),
  knowsWays: (target: Readonly<Point>) => directions().knows(target),
  directionsFrame: () => ways?.frame(),
})
