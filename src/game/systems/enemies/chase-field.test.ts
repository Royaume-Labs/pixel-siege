import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { Player } from "@/game/entities/player/player"
import { EnemySystem } from "@/game/systems/enemies/enemy-system"
import { createBox } from "@/game/systems/player/player-test-world"
import { bareMap } from "@/game/world/map-test-helper"
import { World } from "@/game/world/world"
import type { MapDefinition } from "@/game/world/map-definition"

const DT = 0.05
/** A wall 3 m high across the north, between a zombie at 30 m and the player. */
const WALL = createBox({ minx: -30, maxx: 30, miny: 0, maxy: 3, minz: 10, maxz: 11 })

/** A bare map whose every way points east: the straight line is never the way it knows. */
const eastWays = (): MapDefinition => ({
  ...bareMap(),
  directionAt: (_x, _z, _target, out) => {
    out.x = 1
    out.z = 0
    return true
  },
})
/** A bare map that knows no way. */
const noWays = (): MapDefinition => ({
  ...bareMap(),
  directionAt: () => false,
})

const setup = (map: MapDefinition, wall: boolean) => {
  const events = new EventBus()
  const player = new Player({
    events,
    position: { x: 0, y: 0, z: 0 },
  })
  const world = new World({ generator: map }).regenerate("CHASE")

  if (wall) world.addCollider(WALL)

  const system = new EnemySystem({
    events,
    world,
    getPlayer: () => player,
    random: () => 0.5,
  })
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += DT) system.update(DT)
  }
  const zombieAt = (z: number) => {
    const zombie = system.spawn("zombie-standard", { x: 0, z })

    zombie.spawnT = 0
    return zombie
  }

  return { system, run, zombieAt }
}

describe("the chase", () => {
  it("walks straight at a player it sees over ground one walks, whatever way the map knows", () => {
    const { run, zombieAt } = setup(eastWays(), false)
    const zombie = zombieAt(30)

    run(2)

    expect(zombie.position.x).toBeCloseTo(0, 5)
    expect(zombie.position.z).toBeLessThan(30)
  })

  it("follows the way the map knows when a wall stands between, and faces that way", () => {
    const { run, zombieAt } = setup(eastWays(), true)
    const zombie = zombieAt(30)

    run(2)

    // East, as the map says: not into the wall.
    expect(zombie.position.x).toBeGreaterThan(2)
    expect(zombie.position.z).toBeCloseTo(30, 5)
    // Its -Z looks along its way: east.
    expect(-Math.sin(zombie.yaw)).toBeCloseTo(1, 1)
    expect(-Math.cos(zombie.yaw)).toBeCloseTo(0, 1)
  })

  it("walks straight where the map knows no way", () => {
    const { run, zombieAt } = setup(noWays(), true)
    const zombie = zombieAt(30)

    run(2)

    expect(zombie.position.x).toBeCloseTo(0, 5)
    expect(zombie.position.z).toBeLessThan(30)
  })
})
