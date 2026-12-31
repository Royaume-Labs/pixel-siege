import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { BOSS } from "@/game/data/boss"
import { ENEMY_TUNING } from "@/game/data/enemy-tuning"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import { Player } from "@/game/entities/player/player"
import { createBox, createBoxWorld } from "@/game/systems/player/player-test-world"
import { applyEnemyRow, enemyRow } from "@/game/systems/multiplayer/rows"
import { ENEMY_EVENTS, EnemySystem } from "@/game/systems/enemies/enemy-system"
import type { Enemy } from "@/game/entities/enemy/enemy"
import type { World } from "@/game/world/world"

const DT = 0.05
/** A wall 3 m high across the north, 20 m from the player. */
const WALL = createBox({ minx: -30, maxx: 30, miny: 0, maxy: 3, minz: 20, maxz: 21 })
const RING = ENEMY_TUNING.relocateRing

const setup = ({
  box = null,
  others = [],
  random,
}: {
  box?: ReturnType<typeof createBox> | null
  others?: Player[]
  random?: () => number
} = {}) => {
  const events = new EventBus()
  const player = new Player({
    events,
    position: { x: 0, y: 0, z: 0 },
  })
  const rng = new SeededRandom(hashSeed("relocation:test"))
  const world = createBoxWorld({ box })
  const system = new EnemySystem({
    events,
    world,
    getPlayer: () => player,
    getPlayers: () => [player, ...others],
    random: random ?? (() => rng.next()),
  })
  const step = () => system.update(DT)
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += DT) step()
  }
  return { events, player, world, system, step, run }
}

const away = (enemy: Enemy, player: Player) => Math.hypot(enemy.position.x - player.position.x, enemy.position.z - player.position.z)

/** What bringing a zombie back means, wherever it landed. */
const expectBroughtBack = (enemy: Enemy, player: Player, world: World) => {
  const { position } = enemy

  expect(away(enemy, player)).toBeGreaterThanOrEqual(RING.min)
  expect(away(enemy, player)).toBeLessThanOrEqual(RING.max)
  expect(position.y).toBe(world.heightAt(position.x, position.z))
  expect(world.spawnManager.isFreeSpot(position.x, position.z)).toBe(true)
  expect(world.collideCircle(position, enemy.radius, position.y, enemy.height).hit).toBe(false)

  // Nothing between the eye of the player and the body coming up.
  const x = position.x - player.position.x
  const y = position.y + 1.2 - PLAYER_DIMENSIONS.eyeHeight
  const z = position.z - player.position.z
  const length = Math.hypot(x, y, z)
  expect(world.rayWorld(player.position.x, PLAYER_DIMENSIONS.eyeHeight, player.position.z, x / length, y / length, z / length, length)).toBeNull()

  // Out of the ground again, as at its spawn: it does not attack meanwhile, but can be shot.
  expect(enemy.state).toBe("spawning")
  expect(enemy.spawnT).toBe(enemy.spawnDuration)
  expect(enemy.isImmune()).toBe(false)
}

/** Steps until `enemy` goes under the ground again, and says how long that took. */
const untilBroughtBack = (enemy: Enemy, step: () => void, limit: number) => {
  let waited = 0

  while (enemy.spawnT <= 0 && waited < limit) {
    step()
    waited += DT
  }

  expect(enemy.spawnT).toBeGreaterThan(0)
  return waited
}

/** A zombie standing out of reach, its walk frozen: only the rules can move it. */
const parked = (system: EnemySystem, x: number, z: number) => {
  const zombie = system.spawn("zombie-standard", { x, z })
  zombie.spawnT = 0
  zombie.speed = 0
  return zombie
}

describe("EnemyRelocation", () => {
  it("brings back a zombie caught behind a wall, within sight of the player", () => {
    const { events, player, world, system, step, run } = setup({ box: WALL })
    const spawned: unknown[] = []
    events.on(ENEMY_EVENTS.SPAWNED, (event) => spawned.push(event))
    const zombie = system.spawn("zombie-standard", { x: 0, z: 40 })

    run(ENEMY_TUNING.spawnTime + DT)
    expect(zombie.spawnT).toBeLessThanOrEqual(0)

    const waited = untilBroughtBack(zombie, step, 30)

    // The walk to the wall, then `stuckRelocate` seconds leaning on it: no sooner, not much later.
    expect(waited).toBeGreaterThan(ENEMY_TUNING.stuckRelocate)
    expect(waited).toBeLessThan(ENEMY_TUNING.stuckRelocate + 8)
    expectBroughtBack(zombie, player, world)

    // The same zombie, not a new one: it is neither a kill nor a spawn.
    expect(system.enemies).toEqual([zombie])
    expect(system.kills).toBe(0)
    expect(spawned).toHaveLength(1)

    run(ENEMY_TUNING.spawnTime + 2)
    expect(zombie.state).toBe("moving")
    expect(away(zombie, player)).toBeLessThan(RING.min)
  })

  it("brings back a zombie left far behind", () => {
    const { player, world, system, step, run } = setup()
    const zombie = parked(system, 0, 70)

    run(ENEMY_TUNING.farRelocate - 0.2)
    expect(zombie.position.z).toBe(70)

    // `farRelocate` seconds to the frame, then the same checks as behind a wall.
    expect(untilBroughtBack(zombie, step, 1)).toBeLessThanOrEqual(0.25)
    expectBroughtBack(zombie, player, world)
  })

  it("leaves a zombie that keeps coming alone", () => {
    const { player, system, step } = setup()
    const zombie = system.spawn("zombie-standard", { x: 0, z: 50 })
    zombie.spawnT = 0
    let stride = 50

    for (let t = 0; t < 30; t += DT) {
      step()
      const distance = away(zombie, player)
      // It only ever walked, a step at a time.
      expect(stride - distance).toBeLessThan(zombie.speed * DT * 1.01)
      stride = Math.min(stride, distance)
    }

    expect(zombie.spawnT).toBeLessThanOrEqual(0)
    expect(zombie.state).not.toBe("spawning")
    expect(away(zombie, player)).toBeLessThan(RING.min)
    expect(player.hp).toBeLessThan(player.maxHp)
  })

  it("never brings back the king, his tiger, a summoned zombie nor one still emerging", () => {
    const { system, run } = setup()
    const king = system.spawn(BOSS.king, { x: 0, z: 70 })
    const tiger = system.spawn(BOSS.tiger, { x: 6, z: 70 })
    const summoned = parked(system, 0, -70)
    const emerging = parked(system, 70, 0)
    summoned.summonedBy = king.id
    emerging.spawnT = 100
    king.spawnT = tiger.spawnT = 0
    const places = [king, tiger, summoned, emerging].map(({ position }) => ({ ...position }))

    run(ENEMY_TUNING.farRelocate * 2)

    for (const [index, enemy] of [king, tiger, summoned, emerging].entries()) {
      expect(enemy.position).toEqual(places[index])
    }

    expect(king.spawnT).toBe(0)
    expect(tiger.spawnT).toBe(0)
    expect(summoned.spawnT).toBe(0)
    expect(emerging.spawnT).toBeCloseTo(100 - ENEMY_TUNING.farRelocate * 2)
  })

  it("lets a zombie under a blow land it first", () => {
    const { system, step, run } = setup()
    const zombie = parked(system, 0, 70)

    run(ENEMY_TUNING.farRelocate - 0.1)
    zombie.startAttack(() => 0)
    run(0.5)

    expect(zombie.position.z).toBe(70)
    expect(zombie.attack).not.toBeNull()

    untilBroughtBack(zombie, step, 2)
    expect(zombie.attack).toBeNull()
  })

  it("brings back three zombies a second at most, however many wait", () => {
    const { system, step } = setup()
    const horde = Array.from({ length: 20 }, (_, index) => {
      const angle = (index / 20) * Math.PI * 2
      return parked(system, Math.cos(angle) * 70, Math.sin(angle) * 70)
    })
    const waiting = [...horde]
    const brought: number[] = []
    let clock = 0

    while (waiting.length && clock < 30) {
      step()

      for (let index = waiting.length - 1; index >= 0; index--) {
        if (waiting[index]!.spawnT > 0) {
          brought.push(clock)
          waiting.splice(index, 1)
        }
      }

      clock += DT
    }

    expect(waiting).toHaveLength(0)
    expect(brought[0]).toBeGreaterThanOrEqual(ENEMY_TUNING.farRelocate - DT)

    for (const at of brought) {
      expect(brought.filter((other) => other >= at && other < at + 1).length).toBeLessThanOrEqual(3)
    }
  })

  it("keeps what the zombie had: health, wounds, pace", () => {
    const { player, world, system, step, run } = setup()
    const zombie = parked(system, 0, 70)
    zombie.isAttacked(50)
    zombie.wound({ zone: "legs", x: 0, y: 0, z: 0 }, 1e6, "shot")
    const before = {
      hp: zombie.hp,
      maxHp: zombie.maxHp,
      speed: zombie.speed,
      height: zombie.height,
      kind: zombie.kind,
      wounds: { ...zombie.wounds },
    }

    expect(before.hp).toBe(before.maxHp - 50)
    expect(zombie.wounds.legs).toBe(true)

    run(ENEMY_TUNING.farRelocate - 0.2)
    untilBroughtBack(zombie, step, 1)
    expectBroughtBack(zombie, player, world)

    expect(zombie.hp).toBe(before.hp)
    expect(zombie.maxHp).toBe(before.maxHp)
    expect(zombie.speed).toBe(before.speed)
    expect(zombie.height).toBe(before.height)
    expect(zombie.kind).toBe(before.kind)
    expect(zombie.wounds).toEqual(before.wounds)
    // Coming out of the ground again, it is shot like any other.
    expect(zombie.isAttacked(50)).toBe(50)
    expect(zombie.hp).toBe(before.hp - 50)
  })

  it("does the same for the same draws", () => {
    const bringBack = () => {
      const { system, step, run } = setup({ box: WALL })
      const zombie = system.spawn("zombie-runner", { x: 5, z: 40 })

      run(ENEMY_TUNING.spawnTime + DT)
      untilBroughtBack(zombie, step, 40)
      return { ...zombie.position, yaw: zombie.yaw }
    }

    expect(bringBack()).toEqual(bringBack())
  })

  it("keeps the spot clear of every player and of what stands on the map", () => {
    // Three draws at the spawn, then a spot by the other player, one on a kerb, one in the clear.
    const draws = [0.5, 0.5, 0.5, 0, 0.5, 0.5, 0.5, 0.25, 0.5]
    let next = 0
    const other = new Player({
      events: new EventBus(),
      position: { x: 14, y: 0, z: 0 },
    })
    const { player, world, system, step, run } = setup({
      others: [other],
      random: () => draws[next++] ?? 0.5,
    })
    // Free to the spawn points (under 50 cm), yet too high to stand on: only the body's own query refuses it.
    world.addCollider(createBox({ minx: -21.5, maxx: -17, miny: 0, maxy: 0.48, minz: -1.5, maxz: 1.5 }))
    const zombie = parked(system, 0, 70)

    run(ENEMY_TUNING.farRelocate - 0.2)
    untilBroughtBack(zombie, step, 1)
    expectBroughtBack(zombie, player, world)
    expect(away(zombie, other)).toBeGreaterThanOrEqual(ENEMY_TUNING.relocateKeepOff)
    expect(zombie.position.x).toBeCloseTo(0)
    expect(zombie.position.z).toBeCloseTo(RING.min + (RING.max - RING.min) * Math.sqrt(0.5))
  })

  it("tells a guest from its row to dig out again", () => {
    const { events, system, step, run } = setup()
    const zombie = parked(system, 0, 70)

    run(ENEMY_TUNING.farRelocate - 0.2)
    untilBroughtBack(zombie, step, 1)
    const row = enemyRow(zombie)
    expect(row.spawnT).toBe(ENEMY_TUNING.spawnTime)

    const guest = new EnemySystem({
      events,
      world: createBoxWorld(),
      getPlayer: () => null,
      random: () => 0.5,
    })
    const mirrored = guest.adopt(zombie.id, zombie.kind, { x: 0, y: 0, z: 70 }, 1)
    mirrored.spawnT = 0
    applyEnemyRow(mirrored, row)

    expect(mirrored.position.x).toBe(row.x)
    expect(mirrored.position.z).toBe(row.z)
    expect(mirrored.spawnT).toBe(ENEMY_TUNING.spawnTime)
    expect(mirrored.spawnDuration).toBe(zombie.spawnDuration)
    expect(mirrored.state).toBe("spawning")
  })
})
