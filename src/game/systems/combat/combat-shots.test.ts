import { describe, expect, it } from "vitest"
import { PLAYER_VIEWS } from "@/game/core/constants"
import { EventBus } from "@/game/core/event-bus"
import { COMBAT_TUNING } from "@/game/data/weapon-profiles"
import { ACTOR_EVENTS } from "@/game/entities/actor"
import type { ActorHitEvent, ActorKilledEvent } from "@/game/entities/actor"
import type { DamageSource } from "@/game/weapons/damage"
import { createBox, createBoxWorld } from "@/game/systems/player/player-test-world"
import { createEnemy, setup, pressFire } from "@/game/systems/combat/combat-test-helper"

describe("CombatSystem shots", () => {
  describe("hitscan", () => {
    it("routes the hit through Actor.isAttacked with a structured damage source", () => {
      const enemy = createEnemy({
        position: { x: 0, y: 0, z: 5 },
      })
      const hits: ActorHitEvent[] = []
      const bus = enemy.events as EventBus
      bus.on(ACTOR_EVENTS.HIT, (payload: ActorHitEvent) => hits.push(payload))
      const ctx = setup({
        weapons: ["pistol"],
        enemies: [enemy],
      })

      pressFire(ctx)

      expect(hits).toHaveLength(1)
      expect(enemy.hp).toBe(74)
      expect(hits[0].damage).toBe(26)
      expect(hits[0].source).toEqual({ attacker: ctx.player, weaponId: "pistol", rarity: "common", damageType: "hitscan", critical: false })
      expect(ctx.fired).toHaveLength(1)
      expect(ctx.fired[0]).toMatchObject({
        player: ctx.player,
        weaponId: "pistol",
        rarity: "common",
        hit: true,
        killed: false,
        spawned: false,
        empty: false,
        sfx: "pistol",
      })
      expect(ctx.fired[0].fx.beams).toHaveLength(1)
      const beam = ctx.fired[0].fx.beams[0]
      expect(beam.color).toBe(0xffe9a8)
      expect(beam.life).toBe(0.06)
      expect(beam.thickness).toBe(0.035)
      // First-person muzzle: eye + right * 0.34 + forward * 0.62 - up * 0.3
      expect(beam.from.x).toBeCloseTo(-0.34)
      expect(beam.from.y).toBeCloseTo(1.34)
      expect(beam.from.z).toBeCloseTo(0.62)
      expect(ctx.fired[0].fx.particles.length).toBeGreaterThanOrEqual(1)
    })

    it("reports a kill and marks the target dead", () => {
      const enemy = createEnemy({
        position: { x: 0, y: 0, z: 5 },
        maxHp: 20,
      })
      const kills: ActorKilledEvent[] = []
      const bus = enemy.events as EventBus
      bus.on(ACTOR_EVENTS.KILLED, (payload: ActorKilledEvent) => kills.push(payload))
      const ctx = setup({
        weapons: ["pistol"],
        enemies: [enemy],
      })

      pressFire(ctx)

      expect(kills).toHaveLength(1)
      expect((kills[0].source as DamageSource).weaponId).toBe("pistol")
      expect(enemy.alive).toBe(false)
      expect(ctx.fired[0].killed).toBe(true)
      expect(ctx.fired[0].hit).toBe(true)

      // A second shot at the dead enemy deals no further damage.
      ctx.player.weaponry.fireCd = 0
      pressFire(ctx)
      expect(kills).toHaveLength(1)
      expect(ctx.fired[1].hit).toBe(false)
    })

    it("misses when the enemy is outside the aim direction", () => {
      const enemy = createEnemy({
        position: { x: 5, y: 0, z: 5 },
      })
      const ctx = setup({
        weapons: ["pistol"],
        enemies: [enemy],
      })

      pressFire(ctx)

      expect(enemy.hp).toBe(100)
      expect(ctx.fired[0].hit).toBe(false)
    })

    it("applies rarity, hawk damage and hawk spread reduction", () => {
      const enemy = createEnemy({
        position: { x: 0, y: 0, z: 5 },
      })
      const ctx = setup({
        weapons: [["pistol", { rarityIdx: 2 }]],
        mods: ["hawk"],
        enemies: [enemy],
      })

      pressFire(ctx)

      expect(enemy.hp).toBeCloseTo(100 - 26 * 1.26 * 1.15)
      expect(ctx.fired[0].rarity).toBe("rare")
    })

    it("applies the shotgun pellet falloff with distance", () => {
      const near = createEnemy({
        id: 2,
        position: { x: 0, y: 0, z: 4 },
        maxHp: 1000,
        height: 4,
      })
      const nearCtx = setup({
        weapons: ["shotgun"],
        enemies: [near],
      })
      pressFire(nearCtx)
      // The ray enters the cylinder 0.4 before its center.
      const nearFalloff = 1 - (4 - 0.4) / 26
      expect(near.hp).toBeCloseTo(1000 - 9 * 14 * nearFalloff)
      expect(nearCtx.fired[0].fx.beams).toHaveLength(9)

      const far = createEnemy({
        id: 2,
        position: { x: 0, y: 0, z: 22 },
        maxHp: 1000,
        height: 4,
      })
      const farCtx = setup({
        weapons: ["shotgun"],
        enemies: [far],
      })
      pressFire(farCtx)
      // 1 - 21.6 / 26 = 0.169 → clamped to the 0.35 floor.
      expect(far.hp).toBeCloseTo(1000 - 9 * 14 * 0.35)
    })

    it("pierces multiple targets up to the weapon pierce count, nearest first", () => {
      const first = createEnemy({
        id: 2,
        position: { x: 0, y: 0, z: 4 },
        maxHp: 1000,
        height: 4,
      })
      const second = createEnemy({
        id: 3,
        position: { x: 0, y: 0, z: 8 },
        maxHp: 1000,
        height: 4,
      })
      const third = createEnemy({
        id: 4,
        position: { x: 0, y: 0, z: 12 },
        maxHp: 1000,
        height: 4,
      })
      const fourth = createEnemy({
        id: 5,
        position: { x: 0, y: 0, z: 16 },
        maxHp: 1000,
        height: 4,
      })
      const ctx = setup({
        weapons: ["sniper"],
        enemies: [fourth, third, second, first],
      })

      pressFire(ctx)

      expect(first.hp).toBeCloseTo(1000 - 210)
      expect(second.hp).toBeCloseTo(1000 - 210)
      expect(third.hp).toBeCloseTo(1000 - 210)
      // Sniper pierces 2 extra targets: the fourth one is spared.
      expect(fourth.hp).toBe(1000)
      expect(ctx.fired[0].fx.beams[0]).toMatchObject({ life: 0.18, thickness: 0.07 })
    })

    it("stops at a wall and throws impact particles", () => {
      const box = createBox({ minx: -1, maxx: 1, miny: 0, maxy: 3, minz: 4, maxz: 5 })
      const ctx = setup({
        weapons: ["pistol"],
        world: createBoxWorld({ box }),
      })

      pressFire(ctx)

      const [beam] = ctx.fired[0].fx.beams
      expect(beam.to.x).toBeCloseTo(0)
      // The bullet goes straight along the aim: the kick of this shot moves the next one.
      expect(beam.to.y).toBeCloseTo(1.64, 2)
      expect(beam.to.z).toBeCloseTo(3.99, 2)
      expect(ctx.fired[0].hit).toBe(false)
      expect(ctx.fired[0].fx.particles).toHaveLength(2)
    })

    it("shoots from the third-person muzzle", () => {
      const ctx = setup({
        weapons: ["pistol"],
        view: PLAYER_VIEWS.THIRD_PERSON,
      })

      pressFire(ctx)

      // yaw = PI → right = (-1, 0), forward = (0, 1)
      expect(ctx.system.origin.muzzle.x).toBeCloseTo(-0.22)
      expect(ctx.system.origin.muzzle.y).toBeCloseTo(1.06)
      expect(ctx.system.origin.muzzle.z).toBeCloseTo(1.2)
    })
  })

  describe("mods", () => {
    it("explodes on world hits with explosive rounds and damages nearby enemies", () => {
      const box = createBox({ minx: -1, maxx: 1, miny: 0, maxy: 3, minz: 4, maxz: 5 })
      const bystander = createEnemy({
        id: 2,
        position: { x: 1.5, y: 0, z: 5.5 },
      })
      const ctx = setup({
        weapons: ["pistol"],
        mods: ["explosive"],
        enemies: [bystander],
        world: createBoxWorld({ box }),
      })

      pressFire(ctx)

      expect(ctx.explosionEvents).toHaveLength(1)
      expect(ctx.explosionEvents[0]).toMatchObject({ radius: 2.4, hits: 1 })
      expect(ctx.explosionEvents[0].source).toMatchObject({ attacker: ctx.player, weaponId: "pistol", damageType: "explosion" })
      expect(bystander.hp).toBeLessThan(100)
      expect(bystander.hp).toBeGreaterThan(0)
      const expectedFactor = 26 * 0.45
      const dx = 1.5 - 0
      const dz = 5.5 - 4
      const dy = 0 + 0.72 - 1.64
      const distance = Math.hypot(dx, dz, dy)
      const falloff = Math.max(0.25, 1 - distance / (2.4 + 0.4))
      expect(bystander.hp).toBeCloseTo(100 - expectedFactor * falloff)
    })

    it("does not spawn explosive rounds for non-hitscan deliveries", () => {
      const ctx = setup({
        weapons: ["axe"],
        mods: ["explosive"],
        enemies: [
          createEnemy({
            position: { x: 0, y: 0, z: 2 },
          }),
        ],
      })

      pressFire(ctx)

      expect(ctx.explosionEvents).toHaveLength(0)
    })
  })

  describe("melee", () => {
    it("hits enemies inside the arc with damage and knockback", () => {
      const front = createEnemy({
        id: 2,
        position: { x: 0, y: 0, z: 2 },
      })
      const behind = createEnemy({
        id: 3,
        position: { x: 0, y: 0, z: -2 },
      })
      const side = createEnemy({
        id: 4,
        position: { x: 4, y: 0, z: 0 },
      })
      const far = createEnemy({
        id: 5,
        position: { x: 0, y: 0, z: 5 },
      })
      const ctx = setup({
        weapons: ["axe"],
        enemies: [front, behind, side, far],
      })

      pressFire(ctx)

      // The first of the three stabs deals 0.4 of the 35 damage of the knife.
      expect(front.hp).toBeCloseTo(100 - 35 * 0.4)
      expect(front.knock).toEqual({ x: 0, z: 5, t: 0.18 })
      expect(behind.hp).toBe(100)
      expect(side.hp).toBe(100)
      expect(far.hp).toBe(100)
      expect(ctx.fired[0].hit).toBe(true)
      expect(ctx.player.weaponry.swingT).toBe(ctx.player.weaponry.swingDur)
      expect(ctx.player.weaponry.current!.mag).toBe(Infinity)
      expect(ctx.fired[0].fx.beams).toHaveLength(1)
      expect(ctx.fired[0].fx.beams[0]).toMatchObject({ color: 0xfff2c0, life: 0.12, thickness: 0.05 })
    })

    it("strikes only the nearest zombie of the arc whole, the others a graze", () => {
      const front = createEnemy({
        id: 2,
        position: { x: 0.3, y: 0, z: 1.5 },
      })
      const farther = createEnemy({
        id: 3,
        position: { x: -0.3, y: 0, z: 2.2 },
      })
      const ctx = setup({
        weapons: ["axe"],
        enemies: [farther, front],
      })

      pressFire(ctx)

      const stab = 35 * 0.4
      expect(front.hp).toBeCloseTo(100 - stab)
      expect(farther.hp).toBeCloseTo(100 - stab * COMBAT_TUNING.meleeGraze)
      expect(COMBAT_TUNING.meleeGraze).toBe(0.5)
    })
  })

  describe("tesla", () => {
    it("hits the best primary target in the cone then chains with falloff", () => {
      const primary = createEnemy({
        id: 2,
        position: { x: 0, y: 0, z: 6 },
        maxHp: 200,
      })
      const close = createEnemy({
        id: 3,
        position: { x: 1.2, y: 0, z: 6 },
        maxHp: 200,
      })
      const far = createEnemy({
        id: 4,
        position: { x: 2.4, y: 0, z: 6 },
        maxHp: 200,
      })
      const isolated = createEnemy({
        id: 5,
        position: { x: 13, y: 0, z: 6 },
        maxHp: 200,
      })
      const behind = createEnemy({
        id: 6,
        position: { x: 0, y: 0, z: -6 },
        maxHp: 200,
      })
      const ctx = setup({
        weapons: ["tesla"],
        enemies: [far, isolated, close, primary, behind],
      })

      pressFire(ctx)

      expect(primary.hp).toBeCloseTo(200 - 42)
      expect(close.hp).toBeCloseTo(200 - 42 * 0.72)
      expect(far.hp).toBeCloseTo(200 - 42 * 0.72 ** 2)
      expect(isolated.hp).toBe(200)
      expect(behind.hp).toBe(200)
      expect(ctx.fired[0].hit).toBe(true)
      expect(ctx.fired[0].fx.beams).toHaveLength(3)
    })

    it("consumes the shot and reports an empty discharge when nothing is in the cone", () => {
      const behind = createEnemy({
        position: { x: 0, y: 0, z: -6 },
      })
      const ctx = setup({
        weapons: ["tesla"],
        enemies: [behind],
      })

      pressFire(ctx)

      expect(behind.hp).toBe(100)
      expect(ctx.fired).toHaveLength(1)
      expect(ctx.fired[0]).toMatchObject({ hit: false, empty: true })
      expect(ctx.emptied).toEqual([{ player: ctx.player, weaponId: "tesla", outOfAmmo: false }])
      expect(ctx.player.weaponry.current!.mag).toBe(19)
      expect(behind.hp).toBe(100)
    })
  })

  describe("rocket", () => {
    it("spawns a projectile with the rocket tuning", () => {
      const ctx = setup({
        weapons: ["rocket"],
      })

      pressFire(ctx)

      expect(ctx.projectiles.projectiles).toHaveLength(1)
      const projectile = ctx.projectiles.projectiles[0]
      expect(projectile).toMatchObject({
        weaponId: "rocket",
        definitionId: "rocket",
        gravity: COMBAT_TUNING.projectileGravity,
        life: COMBAT_TUNING.projectileLife,
        minY: COMBAT_TUNING.projectileMinY,
        damage: 150,
      })
      // The projectile leaves flat along the aim: the kick of the shot moves the next one.
      expect(projectile.vz).toBeCloseTo(34, 1)
      expect(projectile.vy).toBeCloseTo(0, 3)
      expect(projectile.vx).toBeCloseTo(0)
      expect(projectile.payloads).toEqual([
        { type: "damage" },
        { type: "explode", radius: 5.5, damagePlayer: 0 },
      ])
      expect(ctx.fired[0]).toMatchObject({ weaponId: "rocket", hit: false, spawned: true })
    })

    it("resolves the direct hit and the explosion on an enemy impact", () => {
      // First-person muzzle x is -0.34 at the default yaw.
      const target = createEnemy({
        id: 2,
        position: { x: -0.34, y: 0, z: 6 },
        maxHp: 100,
      })
      const bystander = createEnemy({
        id: 3,
        position: { x: -0.34, y: 0, z: 6.8 },
        maxHp: 1000,
      })
      const ctx = setup({
        weapons: ["rocket"],
        enemies: [target, bystander],
      })

      pressFire(ctx)

      for (let i = 0; i < 10; i++) ctx.projectiles.update(0.05)

      expect(target.alive).toBe(false)
      expect(bystander.hp).toBeLessThan(1000)
      expect(ctx.explosionEvents).toHaveLength(1)
      expect(ctx.explosionEvents[0]).toMatchObject({ radius: 5.5, hits: 1, playerHit: false })
      expect(ctx.explosionEvents[0].source).toMatchObject({ attacker: ctx.player, weaponId: "rocket", damageType: "explosion" })
      expect(ctx.projectiles.projectiles).toHaveLength(0)
    })

    it("explodes on the world impact point", () => {
      const box = createBox({ minx: -2, maxx: 2, miny: 0, maxy: 4, minz: 5, maxz: 6 })
      const bystander = createEnemy({
        id: 2,
        position: { x: 0.5, y: 0, z: 4.5 },
      })
      const ctx = setup({
        weapons: ["rocket"],
        enemies: [bystander],
        world: createBoxWorld({ box }),
      })

      pressFire(ctx)

      for (let i = 0; i < 10; i++) ctx.projectiles.update(0.05)

      expect(ctx.explosionEvents).toHaveLength(1)
      expect(ctx.explosionEvents[0].hits).toBe(1)
      expect(bystander.hp).toBeLessThan(100)
    })

    it("deals no self damage from the rocket blast", () => {
      const ctx = setup({
        weapons: ["rocket"],
      })
      ctx.player.position.z = 0.1

      pressFire(ctx)

      for (let i = 0; i < 100; i++) ctx.projectiles.update(0.05)

      expect(ctx.explosionEvents).toHaveLength(1)
      expect(ctx.explosionEvents[0].playerHit).toBe(false)
      expect(ctx.player.hp).toBe(100)
    })
  })
})
