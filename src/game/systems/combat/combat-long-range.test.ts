import { describe, expect, it } from "vitest"
import { PLAYER_VIEWS } from "@/game/core/constants"
import { EventBus } from "@/game/core/event-bus"
import { STANDARD_ZOMBIE } from "@/game/data/zombies/standard"
import { MAX_HIT_SHARE } from "@/game/data/zombies/spawn-rules"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import { StandardZombie } from "@/game/entities/enemy/zombies/standard-zombie"
import { aimDirection } from "@/game/weapons/capabilities/deliveries"
import { World } from "@/game/world/world"
import { DEFAULT_MODE, mapForMode } from "@/game/world/maps"
import { shoulderPivot } from "@/game/systems/camera/third-person-framing"
import { createBox, createBoxWorld } from "@/game/systems/player/player-test-world"
import { pressFire, setup, type Context } from "@/game/systems/combat/combat-test-helper"
import type { BodyZone } from "@/game/entities/enemy/wounds"

const SPEC = STANDARD_ZOMBIE
/** Where a shot is aimed on a body, as a share of its height: the middle of the torso, of the head. */
const AIMED_AT = { torso: 0.6, head: 0.9 } as const

type Zone = keyof typeof AIMED_AT

interface Aim {
  view: (typeof PLAYER_VIEWS)[keyof typeof PLAYER_VIEWS]
  /** Sights up behind the shoulder: the pivot comes closer in. */
  aiming?: boolean
}

const FIRST_PERSON: Aim = { view: PLAYER_VIEWS.FIRST_PERSON }
const THIRD_PERSON: Aim = { view: PLAYER_VIEWS.THIRD_PERSON }
const SIGHTS_UP: Aim = { view: PLAYER_VIEWS.THIRD_PERSON, aiming: true }
const VIEWS: [string, Aim][] = [
  ["first person", FIRST_PERSON],
  ["third person", THIRD_PERSON],
  ["third person, sights up", SIGHTS_UP],
]

/** A standard zombie past its entrance, during which nothing hurts it. */
const standingZombie = (id: number, x: number, y: number, z: number) => {
  const enemy = new StandardZombie({
    id,
    kind: "zombie-standard",
    definition: SPEC,
    behaviours: [],
    events: new EventBus(),
    position: { x, y, z },
    maxHp: SPEC.hp,
    speed: SPEC.speed,
    damage: SPEC.dmg,
    attackCd: 1,
    yaw: 0,
    avoidDir: 0,
  })
  enemy.spawnT = 0
  return enemy
}

/**
 * Fire `weapon` once with the crosshair pitched `pitch` radians, standing at
 * `feet` and facing `yaw`. The shot leaves along the aim: the kick moves
 * the next one.
 */
const fire = (weapon: string, aim: Aim, pitch: number, enemies: StandardZombie[], world = createBoxWorld(), feet = { x: 0, y: 0, z: 0 }, yaw = Math.PI) => {
  const ctx = setup({
    weapons: [weapon],
    enemies,
    view: aim.view,
    world,
    playerPosition: feet,
  })
  ctx.player.yaw = yaw
  ctx.player.handling.aiming = Boolean(aim.aiming)
  ctx.player.pitch = pitch
  pressFire(ctx)
  return ctx
}

/** Where the shot of `ctx` crossed the body of `enemy`: `null` when it missed. */
const landed = (ctx: Context, enemy: StandardZombie): BodyZone | null => {
  if (!ctx.fired[0]!.hit) return null

  const shot = ctx.system.context!
  // The draw at 0.5 keeps every pellet in the middle of the cone.
  return enemy.locateHit(
    shot.rayOrigin,
    aimDirection(shot.yaw, shot.pitch, 0, () => 0.5),
  ).zone
}

/**
 * Fire `weapon` once at the `zone` of a zombie standing `distance` metres
 * straight ahead on flat open ground, the crosshair exactly on it.
 */
const shoot = (weapon: string, aim: Aim, zone: Zone, distance: number, world = createBoxWorld()) => {
  const feet = { x: 0, y: 0, z: 0 }
  // The crosshair follows the line of the eye, or of the shoulder pivot.
  const pivot =
    aim.view === PLAYER_VIEWS.FIRST_PERSON
      ? { x: 0, y: PLAYER_DIMENSIONS.eyeHeight }
      : shoulderPivot(world, feet, Math.PI, aim.aiming ? 1 : 0, 0, { x: 0, y: 0, z: 0 })
  const enemy = standingZombie(2, pivot.x, 0, distance)
  const ctx = fire(weapon, aim, Math.atan2(AIMED_AT[zone] * SPEC.height - pivot.y, distance), [enemy], world)
  return {
    enemy,
    ctx,
    zone: landed(ctx, enemy),
  }
}

describe("CombatSystem at long range", () => {
  describe.each(VIEWS)("from %s", (_label, aim) => {
    it.each([40, 120, 160] as const)("lands a sniper shot on the torso and on the head of a zombie %i m ahead", (distance) => {
      for (const zone of ["torso", "head"] as const) {
        const shot = shoot("sniper", aim, zone, distance)

        expect(shot.zone).toBe(zone)
        // A zombie never loses more than a share of its health to one hit.
        expect(shot.enemy.hp).toBeCloseTo(SPEC.hp * (1 - MAX_HIT_SHARE))
      }
    })

    it("reaches a zombie further than 160 m", () => {
      for (const distance of [180, 400]) {
        const shot = shoot("sniper", aim, "head", distance)

        expect(shot.zone).toBe("head")
        expect(shot.enemy.hp).toBeLessThan(SPEC.hp)
      }
    })

    it("hits the torso of a zombie 120 m ahead with the rifle", () => {
      const shot = shoot("rifle", aim, "torso", 120)

      expect(shot.zone).toBe("torso")
      expect(shot.enemy.hp).toBeCloseTo(SPEC.hp - 27)
    })
  })

  describe("a thin obstacle between", () => {
    const distance = 120
    const eye = PLAYER_DIMENSIONS.eyeHeight
    const torso = AIMED_AT.torso * SPEC.height
    /** Height of the bullet at `z`, on its way from the eye to the torso. */
    const bulletAt = (z: number) => eye + ((torso - eye) * z) / distance
    const fence = { minx: -3, maxx: 3, minz: 10, maxz: 10.14 }

    it("does not stop the shot when the bullet passes over it", () => {
      // The bullet lowers by half a millimetre across the fence: its top stays 2 mm under the bullet.
      const low = createBox({ ...fence, miny: 0, maxy: bulletAt(fence.maxz) - 0.002 })
      const shot = shoot("sniper", FIRST_PERSON, "torso", distance, createBoxWorld({ box: low }))

      expect(shot.zone).toBe("torso")
      expect(shot.enemy.hp).toBeLessThan(SPEC.hp)
    })

    it("stops the shot where the bullet crosses it", () => {
      const high = createBox({ ...fence, miny: 0, maxy: bulletAt(fence.minz) + 0.002 })
      const shot = shoot("sniper", FIRST_PERSON, "torso", distance, createBoxWorld({ box: high }))

      expect(shot.zone).toBeNull()
      expect(shot.enemy.hp).toBe(SPEC.hp)
      expect(shot.ctx.fired[0]!.fx.beams[0]!.to.z).toBeCloseTo(fence.minz, 1)
    })
  })

  describe("on the relief of Operation Royaume", () => {
    const kingdom = new World({ generator: mapForMode(DEFAULT_MODE) }).regenerate("A")
    /** The first flight, from the market road up to the garrison: it climbs north. */
    const flight = { x: -282, foot: 170 }

    /** Fire from the foot of the flight at the torso of a zombie on the ground `ahead` metres up its axis. */
    const upTheFlight = (ahead: number) => {
      const feet = { x: flight.x, y: kingdom.heightAt(flight.x, flight.foot), z: flight.foot }
      const enemy = standingZombie(2, flight.x, kingdom.heightAt(flight.x, feet.z - ahead), feet.z - ahead)
      const pitch = Math.atan2(enemy.position.y + AIMED_AT.torso * SPEC.height - (feet.y + PLAYER_DIMENSIONS.eyeHeight), ahead)
      return {
        enemy,
        ctx: fire("sniper", FIRST_PERSON, pitch, [enemy], kingdom, feet, 0),
      }
    }

    it("hits a zombie up the slope of the flight", () => {
      const shot = upTheFlight(40)

      expect(landed(shot.ctx, shot.enemy)).toBe("torso")
    })

    it("leaves the shot on the ground when its surface hides the zombie", () => {
      // The crossroads road flattens then climbs again: from the flat, its break hides what stands on the flat beyond.
      const feet = { x: -18, y: kingdom.heightAt(-18, 4), z: 4 }
      const enemy = standingZombie(2, -18, kingdom.heightAt(-18, -89), -89)
      const pitch = Math.atan2(enemy.position.y + AIMED_AT.torso * SPEC.height - (feet.y + PLAYER_DIMENSIONS.eyeHeight), feet.z + 89)
      const ctx = fire("sniper", FIRST_PERSON, pitch, [enemy], kingdom, feet, 0)
      const end = ctx.fired[0]!.fx.beams[0]!.to

      expect(ctx.fired[0]!.hit).toBe(false)
      expect(enemy.hp).toBe(SPEC.hp)
      expect(end.y).toBeCloseTo(kingdom.heightAt(end.x, end.z), 1)
    })
  })
})
