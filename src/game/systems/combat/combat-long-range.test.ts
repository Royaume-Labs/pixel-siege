import { describe, expect, it } from 'vitest'
import { PLAYER_VIEWS } from '../../core/constants.ts'
import { EventBus } from '../../core/event-bus.ts'
import { COMBAT_TUNING } from '../../data/weapon-profiles.ts'
import { STANDARD_ZOMBIE } from '../../data/zombies/standard.ts'
import { MAX_HIT_SHARE } from '../../data/zombies/spawn-rules.ts'
import { PLAYER_DIMENSIONS } from '../../entities/player/player-state.ts'
import { StandardZombie } from '../../entities/enemy/zombies/standard-zombie.ts'
import { aimDirection } from '../../weapons/capabilities/deliveries.ts'
import { World } from '../../world/world.ts'
import { KingdomMap } from '../../world/royaume/kingdom-map.ts'
import { groundHeight } from '../../world/royaume/ground.ts'
import { shoulderPivot } from '../camera/third-person-framing.ts'
import { createBox, createBoxWorld } from '../player/player-test-world.ts'
import { pressFire, setup, type Context } from './combat-test-helper.ts'
import type { BodyZone } from '../../entities/enemy/wounds.ts'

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
  ['first person', FIRST_PERSON],
  ['third person', THIRD_PERSON],
  ['third person, sights up', SIGHTS_UP],
]

/** A standard zombie past its entrance, during which nothing hurts it. */
function standingZombie(id: number, x: number, y: number, z: number) {
  const enemy = new StandardZombie({
    id,
    kind: 'zombie-standard',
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

/** The draw of the tests sits in the middle: the factor of the kick is `recoilPitchMin + 0.5 * recoilPitchRange`. */
const KICK_FACTOR = COMBAT_TUNING.recoilPitchMin + 0.5 * COMBAT_TUNING.recoilPitchRange

/**
 * Fire `weapon` once with the crosshair pitched `pitch` radians, standing at
 * `feet` and facing `yaw`.
 *
 * A shot leaves along its own kick: with the draw at 0.5 the first one goes
 * up by `recoil * recoilPitchFactor * 0.8`, so the aim starts lower by as
 * much. The kick is a rule of its own, not what these tests are about.
 */
function fire(weapon: string, aim: Aim, pitch: number, enemies: StandardZombie[], world = createBoxWorld(), feet = { x: 0, y: 0, z: 0 }, yaw = Math.PI) {
  const ctx = setup({
    weapons: [weapon],
    enemies,
    view: aim.view,
    world,
    playerPosition: feet,
  })
  const recoil = ctx.player.weaponry.current!.definition.stats.recoil ?? 0

  ctx.player.yaw = yaw
  ctx.player.handling.aiming = Boolean(aim.aiming)
  ctx.player.pitch = pitch - recoil * COMBAT_TUNING.recoilPitchFactor * KICK_FACTOR
  pressFire(ctx)
  return ctx
}

/** Where the shot of `ctx` crossed the body of `enemy`: `null` when it missed. */
function landed(ctx: Context, enemy: StandardZombie): BodyZone | null {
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
function shoot(weapon: string, aim: Aim, zone: Zone, distance: number, world = createBoxWorld()) {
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

describe('CombatSystem at long range', () => {
  describe.each(VIEWS)('from %s', (_label, aim) => {
    it.each([40, 120, 160] as const)('lands a sniper shot on the torso and on the head of a zombie %i m ahead', (distance) => {
      for (const zone of ['torso', 'head'] as const) {
        const shot = shoot('sniper', aim, zone, distance)

        expect(shot.zone).toBe(zone)
        // A zombie never loses more than a share of its health to one hit.
        expect(shot.enemy.hp).toBeCloseTo(SPEC.hp * (1 - MAX_HIT_SHARE))
      }
    })

    it('reaches a zombie further than 160 m', () => {
      for (const distance of [180, 400]) {
        const shot = shoot('sniper', aim, 'head', distance)

        expect(shot.zone).toBe('head')
        expect(shot.enemy.hp).toBeLessThan(SPEC.hp)
      }
    })

    it('hits the torso of a zombie 120 m ahead with the rifle', () => {
      const shot = shoot('rifle', aim, 'torso', 120)

      expect(shot.zone).toBe('torso')
      expect(shot.enemy.hp).toBeCloseTo(SPEC.hp - 27)
    })
  })

  it('counts the pellets of a shotgun past the distance of their falloff', () => {
    const shot = shoot('shotgun', FIRST_PERSON, 'torso', 120)

    expect(shot.zone).toBe('torso')
    // 26 m behind, a pellet keeps 35 % of its 14 damage.
    expect(shot.enemy.hp).toBeCloseTo(SPEC.hp - 9 * 14 * 0.35)
  })

  describe('a thin obstacle between', () => {
    const distance = 120
    const eye = PLAYER_DIMENSIONS.eyeHeight
    const torso = AIMED_AT.torso * SPEC.height
    /** Height of the bullet at `z`, on its way from the eye to the torso. */
    const bulletAt = (z: number) => eye + ((torso - eye) * z) / distance
    const fence = { minx: -3, maxx: 3, minz: 10, maxz: 10.14 }

    it('does not stop the shot when the bullet passes over it', () => {
      // The bullet lowers by half a millimetre across the fence: its top stays 2 mm under the bullet.
      const low = createBox({ ...fence, miny: 0, maxy: bulletAt(fence.maxz) - 0.002 })
      const shot = shoot('sniper', FIRST_PERSON, 'torso', distance, createBoxWorld({ box: low }))

      expect(shot.zone).toBe('torso')
      expect(shot.enemy.hp).toBeLessThan(SPEC.hp)
    })

    it('stops the shot where the bullet crosses it', () => {
      const high = createBox({ ...fence, miny: 0, maxy: bulletAt(fence.minz) + 0.002 })
      const shot = shoot('sniper', FIRST_PERSON, 'torso', distance, createBoxWorld({ box: high }))

      expect(shot.zone).toBeNull()
      expect(shot.enemy.hp).toBe(SPEC.hp)
      expect(shot.ctx.fired[0]!.fx.beams[0]!.to.z).toBeCloseTo(fence.minz, 1)
    })
  })

  describe('on the relief of the kingdom', () => {
    const kingdom = new World({ generator: new KingdomMap() }).regenerate('A')
    const ramp = { x: 0, foot: -270 }

    /** Fire from the foot of the ramp at the torso of a zombie on the ground `ahead` metres up its axis. */
    const upTheRamp = (ahead: number) => {
      const feet = { x: ramp.x, y: kingdom.heightAt(ramp.x, ramp.foot - 2), z: ramp.foot - 2 }
      const enemy = standingZombie(2, ramp.x, kingdom.heightAt(ramp.x, feet.z - ahead), feet.z - ahead)
      const pitch = Math.atan2(enemy.position.y + AIMED_AT.torso * SPEC.height - (feet.y + PLAYER_DIMENSIONS.eyeHeight), ahead)
      return {
        enemy,
        ctx: fire('sniper', FIRST_PERSON, pitch, [enemy], kingdom, feet, 0),
      }
    }

    it('hits a zombie up the slope of the ramp', () => {
      const shot = upTheRamp(73)

      expect(landed(shot.ctx, shot.enemy)).toBe('torso')
    })

    it('leaves the shot on the ramp when its surface hides the zombie', () => {
      const shot = upTheRamp(93)
      const end = shot.ctx.fired[0]!.fx.beams[0]!.to

      expect(shot.ctx.fired[0]!.hit).toBe(false)
      expect(shot.enemy.hp).toBe(SPEC.hp)
      expect(end.y).toBeCloseTo(groundHeight(end.x, end.z), 1)
    })
  })
})
