import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { ZOMBIES } from "@/game/data/zombies/index"
import { ACTOR_EVENTS } from "@/game/entities/actor"
import { Player } from "@/game/entities/player/player"
import { createBoxWorld, createBox } from "@/game/systems/player/player-test-world"
import { createDamageSource } from "@/game/weapons/damage"
import { createEnemyBehaviourRegistry } from "@/game/systems/enemies/enemy-behaviours"
import { createEnemyRegistry, EnemyRegistry } from "@/game/systems/enemies/enemy-registry"
import { ENEMY_EVENTS, EnemySystem } from "@/game/systems/enemies/enemy-system"
import type { EnemySystemOptions } from "@/game/systems/enemies/enemy-system"

const DT = 0.05

function setup(options: Partial<EnemySystemOptions> = {}, box: ReturnType<typeof createBox> | null = null) {
  const events = new EventBus()
  const player = new Player({
    events,
    position: { x: 0, y: 0, z: 0 },
  })
  const rng = new SeededRandom(hashSeed("enemy:test"))
  const system = new EnemySystem({
    events,
    world: createBoxWorld({ box }),
    getPlayer: () => player,
    random: () => rng.next(),
    ...options,
  })
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += DT) system.update(DT)
  }
  return { events, player, system, run }
}

describe("EnemyRegistry", () => {
  it("holds every zombie", () => {
    const registry = createEnemyRegistry()
    expect(registry.ids()).toEqual(Object.keys(ZOMBIES))
    expect(registry.get("zombie-king")).toMatchObject(ZOMBIES["zombie-king"])
  })

  it("rejects duplicates, unknown ids and invalid values", () => {
    const registry = createEnemyRegistry()
    const standard = registry.get("zombie-standard")
    expect(() => registry.register(standard)).toThrow(RangeError)
    expect(() => registry.get("nothing")).toThrow(RangeError)
    expect(() => new EnemyRegistry().register({ ...standard, speed: 0 })).toThrow(RangeError)
  })

  it("scales stats with difficulty and wave", () => {
    const enemy = createEnemyRegistry().create("zombie-standard", {
      id: 2,
      position: { x: 0, y: 0, z: 0 },
      difficulty: DIFFICULTIES.hard,
      wave: 3,
      events: new EventBus(),
      random: () => 0.5,
    })
    expect(enemy.maxHp).toBeCloseTo(240 * 1.2 * 1.14)
    expect(enemy.speed).toBeCloseTo(3.1 * 1.08 * 1.024)
    expect(enemy.damage).toBeCloseTo(10 * 1.2)
  })
})

describe("EnemySystem", () => {
  it("holds still while spawning, then chases the player", () => {
    const { system, run } = setup()
    const enemy = system.spawn("zombie-runner", { x: 10, z: 0 })
    run(1.7)
    expect(enemy.position.x).toBe(10)
    run(0.5)
    expect(enemy.position.x).toBeLessThan(10)
    expect(enemy.state).toBe("moving")
  })

  it("hurts the player in the middle of a swing, once", () => {
    const { system, player, run } = setup()
    system.spawn("zombie-standard", { x: 1, z: 0 })
    run(3.3)
    expect(player.maxHp - player.hp).toBe(10)
    expect(player.invuln).toBeGreaterThan(0)
  })

  it("reduces damage with the hardened mod", () => {
    const { system, player, run } = setup()
    player.mods = ["hardened"]
    system.spawn("zombie-standard", { x: 1, z: 0 })
    run(3.3)
    expect(player.maxHp - player.hp).toBe(7.5)
  })

  it("keeps a body out of the player it is shoved into", () => {
    const { system, player, run } = setup()
    const enemy = system.spawn("zombie-standard", { x: 0.3, z: 0 })
    run(3.3)
    const distance = Math.hypot(enemy.position.x - player.position.x, enemy.position.z - player.position.z)
    expect(distance).toBeGreaterThanOrEqual(enemy.radius + 0.79)
    expect(player.hp).toBeLessThan(player.maxHp)
  })

  it("hurts a player running into it, once, without waiting for a swing", () => {
    const { system, player, run } = setup()
    const enemy = system.spawn("zombie-standard", { x: 20, z: 0 })
    run(1.9)
    const gap = enemy.radius + 0.8
    player.position.x = enemy.position.x - gap
    player.position.z = enemy.position.z
    enemy.attackCd = 5
    run(0.2)
    expect(player.maxHp - player.hp).toBeGreaterThan(0)
    const hp = player.hp
    run(0.5)
    expect(player.hp).toBe(hp)
  })

  it("is shot from the ground up, and dies once", () => {
    const { system, player, run, events } = setup()
    player.mods = ["vampire"]
    player.isAttacked(20)
    const killed: unknown[] = []
    events.on(ENEMY_EVENTS.KILLED, (event) => killed.push(event))
    // Still coming out of the ground: no bullet is wasted on it.
    const enemy = system.spawn("zombie-standard", { x: 20, z: 0 })
    expect(enemy.spawnT).toBeGreaterThan(0)
    // Vampire heals the player whose blow it was, 8 a level.
    const blow = createDamageSource({ attacker: player, weaponId: "pistol" })
    enemy.isAttacked(500, blow)
    enemy.isAttacked(500, blow)
    expect(killed).toEqual([{ enemy, score: 100, corpseTime: 1.6 }])
    expect(system.kills).toBe(1)
    expect(player.hp).toBe(player.maxHp - 20 + 8)
    run(DT)
    expect(system.enemies).toHaveLength(0)
  })

  it("removes at least one health point per hit", () => {
    const { system, run } = setup()
    const enemy = system.spawn("zombie-standard", { x: 20, z: 0 })
    run(1.7)
    expect(enemy.isAttacked(0.2)).toBe(1)
  })

  it("runs a registered behaviour for a new archetype", () => {
    const registry = createEnemyRegistry()
    registry.register({
      ...registry.get("zombie-standard"),
      id: "idler",
      behaviours: ["idle"],
    })
    let updates = 0
    const behaviours = createEnemyBehaviourRegistry().register({
      id: "idle",
      update: () => updates++,
    })
    const { system, run } = setup({ registry, behaviours })
    system.spawn("idler", { x: 5, z: 0 })
    run(2)
    expect(updates).toBeGreaterThan(0)
  })

  it("stops listening once disposed", () => {
    const { system, events } = setup()
    const enemy = system.spawn("zombie-standard", { x: 5, z: 0 })
    system.dispose()
    events.emit(ACTOR_EVENTS.KILLED, { actor: enemy })
    expect(system.kills).toBe(0)
    expect(system.enemies).toHaveLength(0)
  })
})
