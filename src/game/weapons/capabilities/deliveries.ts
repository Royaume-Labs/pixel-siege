/**
 * Built-in delivery capabilities.
 *
 * Contract (`CAPABILITY_KINDS.DELIVERY`):
 * `execute(context, config, shot) => { hit, killed, ... }`.
 *
 * A delivery only performs hit detection (rays, arcs, projectiles) and calls
 * the context to apply payloads, explosions and FX requests.
 * It never writes actor state directly: gameplay effects always go through
 * `context.applyPayloads()`, which routes damage to `Actor.isAttacked`.
 *
 * Context provided by the combat system:
 * - `shooter`, `world` (`rayWorld`, `rayEnemies`), `enemies` (target views
 *   `{ actor, x, y, z, radius, height, dead }`), `random()`;
 * - `applyPayloads(payloads, hit)`, `explode(spec)`, `spawnProjectile(spec)`;
 * - `fx` accumulator (`{ beams: [], particles: [] }`).
 */

import { clamp } from "@/shared/utils/math"
import { COMBAT_TUNING } from "@/game/data/weapon-profiles"
import type { BeamConfig, CapabilityConfig, CombatContext, EnemyView, Shot, Vec3 } from "@/game/weapons/types"

export interface MeleeConfig extends CapabilityConfig {
  range?: number
  arc?: number
}

export interface ProjectileConfig extends CapabilityConfig {
  /** Upward speed added to the aim. */
  lift?: number
  speed?: number
  gravity?: number
  life?: number
  damageMultiplier?: number
  inheritSpread?: boolean
  minY?: number
  worldMargin?: number | null
  hitWorld?: boolean
  hitEnemies?: boolean
}

export interface ChainLightningConfig extends CapabilityConfig {
  range?: number
  chain?: number
  chainRange?: number
  chainFalloff?: number
  primaryThickness?: number
  chainThickness?: number
}

const MAX_RANGE = COMBAT_TUNING.maxRange
const PIERCE_STEP = COMBAT_TUNING.pierceStep
const PIERCE_MAX_ITERATIONS = COMBAT_TUNING.pierceMaxIterations

const DEFAULT_BEAM = Object.freeze({ color: 0xffe9a8, life: 0.06, thickness: 0.035, pierceLife: 0.18, pierceThickness: 0.07 })

const aimScratch = { x: 0, y: 0, z: -1 }
const TAU_DIVISOR = 0.5 // `(random() - 0.5) * 2 * spread`

/** The unit vector an aim points along: forward is `(-sin yaw, -cos yaw)` on the ground, raised by the pitch. */
export const aimVector = (yaw: number, pitch: number, out: Vec3 = aimScratch) => {
  const cp = Math.cos(pitch)
  const dx = -Math.sin(yaw) * cp
  const dy = Math.sin(pitch)
  const dz = -Math.cos(yaw) * cp
  const length = Math.hypot(dx, dy, dz) || 1
  out.x = dx / length
  out.y = dy / length
  out.z = dz / length
  return out
}

/**
 * Forward direction with a random offset inside the spread cone: two draws of
 * `random`, and none without a spread.
 *
 * @param spread Radians; `0` gives the exact forward direction (`aimVector`).
 * @param random Gameplay RNG draw in `[0, 1)`.
 */
export const aimDirection = (yaw: number, pitch: number, spread: number, random: () => number, out: Vec3 = aimScratch) => {
  const offsetYaw = spread > 0 ? (random() - TAU_DIVISOR) * 2 * spread : 0
  const offsetPitch = spread > 0 ? (random() - TAU_DIVISOR) * 2 * spread : 0
  return aimVector(yaw + offsetYaw, pitch + offsetPitch, out)
}

const beamFor = (shot: Pick<Shot, "beam" | "pierce">) => {
  const beam: BeamConfig = shot.beam ?? {}
  const color = beam.color ?? DEFAULT_BEAM.color

  if (shot.pierce > 0) {
    return {
      color,
      life: beam.pierceLife ?? DEFAULT_BEAM.pierceLife,
      thickness: beam.pierceThickness ?? DEFAULT_BEAM.pierceThickness,
    }
  }

  return {
    color,
    life: beam.life ?? DEFAULT_BEAM.life,
    thickness: beam.thickness ?? DEFAULT_BEAM.thickness,
  }
}

/**
 * World impact FX and the explosive rounds mod: on the world and on the last
 * zombie the bullet goes through, never for a melee weapon.
 */
const handleWorldHit = (context: CombatContext, shot: Shot, point: Vec3) => {
  context.fx.particles.push({ x: point.x, y: point.y, z: point.z, count: 5, color: 0xffd9a0, speed: 3, life: 0.28, gravity: 10 })

  if (shot.explosiveRound) {
    context.explode({
      x: point.x,
      y: point.y,
      z: point.z,
      radius: shot.explosiveRound.radius,
      damageEnemies: shot.damage * shot.explosiveRound.damageFactor,
      damagePlayer: 0,
      source: shot.source,
    })
  }
}

/** The blast of an explosive round where the bullet stopped. */
const detonate = (context: CombatContext, shot: Shot, point: Vec3) => {
  if (!shot.explosiveRound) return

  context.explode({
    x: point.x,
    y: point.y,
    z: point.z,
    radius: shot.explosiveRound.radius,
    damageEnemies: shot.damage * shot.explosiveRound.damageFactor,
    damagePlayer: 0,
    source: shot.source,
  })
}

/** One ray: pierce, falloff and impact on the world. */
const castRay = (context: CombatContext, shot: Shot, direction: Vec3) => {
  const origin = shot.rayOrigin
  let travelled = 0
  let pierce = shot.pierce
  let tune = shot.pierceTune
  let hitEnemy = false
  let killed = false
  let resT = MAX_RANGE
  const hitList: EnemyView[] = []

  // A level of the tune lets the bullet through one zombie more.
  for (let iter = 0, last = PIERCE_MAX_ITERATIONS + shot.pierceTune; iter < last; iter++) {
    const ox = origin.x + direction.x * (travelled + 0.01)
    const oy = origin.y + direction.y * (travelled + 0.01)
    const oz = origin.z + direction.z * (travelled + 0.01)
    const wr = context.world.rayWorld(ox, oy, oz, direction.x, direction.y, direction.z, MAX_RANGE - travelled, null)
    const tw = wr ? wr.t + travelled : MAX_RANGE
    const er = context.world.rayEnemies(context.enemies, origin.x, origin.y, origin.z, direction.x, direction.y, direction.z, tw, hitList)

    if (er) {
      const view = er.e
      const target = view.actor ?? view
      const falloff = shot.falloff ? clamp(1 - er.t / shot.falloff.maxDistance, shot.falloff.minFactor, 1) : 1
      const point = { x: origin.x + direction.x * er.t, y: origin.y + direction.y * er.t, z: origin.z + direction.z * er.t }
      const result = context.applyPayloads(shot.payload, {
        target,
        point,
        direction: { x: direction.x, y: direction.y, z: direction.z },
        amount: shot.damage * falloff,
        knockback: null,
        source: shot.source,
        weaponId: shot.weaponId,
        damageType: shot.damageType,
      })
      hitEnemy = true
      if (result.killed) killed = true
      if (target.alive === false) view.dead = true
      context.fx.particles.push({ x: point.x, y: point.y, z: point.z, count: 6, color: 0xffe066, speed: 2, life: 0.3, gravity: 2 })
      hitList.push(view)
      travelled = er.t

      if (pierce > 0) {
        pierce -= 1
      } else if (tune > 0 && context.random() < shot.pierceChance) {
        // The pierces of the weapon are used up. The tune is drawn once a
        // bullet: through this zombie, then one more a level, at full damage.
        pierce = tune - 1
        tune = 0
      } else {
        // The bullet stops here: an explosive round goes off around what it hit.
        detonate(context, shot, point)

        resT = er.t
        break
      }

      travelled += PIERCE_STEP

      if (travelled >= MAX_RANGE) break

      continue
    }

    if (wr) {
      handleWorldHit(context, shot, { x: origin.x + direction.x * tw, y: origin.y + direction.y * tw, z: origin.z + direction.z * tw })
    }

    resT = tw
    break
  }

  return { hitEnemy, killed, t: resT }
}

/** Bullets: every firearm. */
export const hitscanDelivery = Object.freeze({
  execute(context: CombatContext, _config: CapabilityConfig, shot: Shot) {
    const pellets = Math.max(1, shot.pellets ?? 1)
    const beam = beamFor(shot)
    const direction = { x: 0, y: 0, z: -1 }
    let hit = false
    let killed = false

    for (let i = 0; i < pellets; i++) {
      aimDirection(shot.yaw, shot.pitch, shot.spread, context.random, direction)
      const result = castRay(context, shot, direction)
      if (result.hitEnemy) hit = true
      if (result.killed) killed = true
      const endDistance = result.t || 30
      const end = {
        x: shot.rayOrigin.x + direction.x * endDistance,
        y: shot.rayOrigin.y + direction.y * endDistance,
        z: shot.rayOrigin.z + direction.z * endDistance,
      }
      context.fx.beams.push({
        from: { x: shot.muzzle.x, y: shot.muzzle.y, z: shot.muzzle.z },
        to: end,
        color: beam.color,
        life: beam.life,
        thickness: beam.thickness,
      })
    }

    return { hit, killed }
  },
})

/** Blow in an arc in front of the player, with knockback. */
export const meleeDelivery = Object.freeze({
  execute(context: CombatContext, config: MeleeConfig, shot: Shot) {
    const shooter = context.shooter
    const melee: MeleeConfig = shot.stats.melee ?? {}
    const range = config.range ?? melee.range ?? 3.0
    const arc = config.arc ?? melee.arc ?? 1.3
    const fx = -Math.sin(shot.yaw)
    const fz = -Math.cos(shot.yaw)
    const cosArc = Math.cos(arc)
    let hit = false
    let killed = false
    /** The zombie the blade reaches first: the one it strikes whole. */
    let nearest = Infinity

    for (const view of context.enemies) {
      if (view.dead) continue

      const ex = view.x - shooter.position.x
      const ez = view.z - shooter.position.z
      const distance = Math.hypot(ex, ez)

      if (distance > range + view.radius) continue
      if ((ex * fx + ez * fz) / (distance || 1) < cosArc) continue

      nearest = Math.min(nearest, distance)
    }

    for (const view of context.enemies) {
      if (view.dead) continue

      const ex = view.x - shooter.position.x
      const ez = view.z - shooter.position.z
      const distance = Math.hypot(ex, ez)

      if (distance > range + view.radius) continue

      const dot = (ex * fx + ez * fz) / (distance || 1)

      if (dot < cosArc) continue

      hit = true
      const target = view.actor ?? view
      const result = context.applyPayloads(shot.payload, {
        target,
        point: { x: view.x, y: view.y + view.height * 0.5, z: view.z },
        direction: { x: fx, y: 0, z: fz },
        // Those behind it catch the back of the blade.
        amount: shot.damage * (distance === nearest ? 1 : COMBAT_TUNING.meleeGraze),
        knockback: { x: ex / (distance || 1), z: ez / (distance || 1) },
        source: shot.source,
        weaponId: shot.weaponId,
        damageType: "melee",
      })
      if (result.killed) killed = true
      if (target.alive === false) view.dead = true
    }

    const bx = shooter.position.x + fx * 2
    const bz = shooter.position.z + fz * 2
    const beam = beamFor(shot)
    context.fx.beams.push({
      from: { x: shot.muzzle.x, y: shot.muzzle.y, z: shot.muzzle.z },
      to: { x: bx, y: 1.2, z: bz },
      color: beam.color,
      life: COMBAT_TUNING.meleeBeamLife,
      thickness: COMBAT_TUNING.meleeBeamThickness,
    })

    return { hit, killed }
  },
})

/** Projectile: rocket or grenade. */
export const projectileDelivery = Object.freeze({
  execute(context: CombatContext, config: ProjectileConfig, shot: Shot) {
    const speed = config.speed ?? 34
    const gravity = config.gravity ?? 2
    const life = config.life ?? 4
    const damageMultiplier = config.damageMultiplier ?? 1
    const spread = config.inheritSpread ? shot.spread : 0
    const direction = aimDirection(shot.yaw, shot.pitch, spread, context.random, { x: 0, y: 0, z: -1 })

    context.spawnProjectile({
      definitionId: shot.weaponId,
      x: shot.muzzle.x,
      y: shot.muzzle.y,
      z: shot.muzzle.z,
      vx: direction.x * speed,
      vy: direction.y * speed + (config.lift ?? 0),
      vz: direction.z * speed,
      gravity,
      life,
      minY: config.minY ?? 0.2,
      worldMargin: config.worldMargin ?? null,
      hitWorld: config.hitWorld !== false,
      hitEnemies: config.hitEnemies !== false,
      damage: shot.damage * damageMultiplier,
      payloads: shot.payload,
      source: shot.source,
      weaponId: shot.weaponId,
    })

    return { hit: false, killed: false, spawned: true }
  },
})

/** Arc that hits a target in a cone, then jumps from one to the next. */
export const chainLightningDelivery = Object.freeze({
  execute(context: CombatContext, config: ChainLightningConfig, shot: Shot) {
    const tesla: ChainLightningConfig = shot.stats.tesla ?? {}
    const range = config.range ?? tesla.range ?? 11
    const chain = config.chain ?? tesla.chain ?? 4
    const chainRange = config.chainRange ?? COMBAT_TUNING.teslaChainRange
    const chainFalloff = config.chainFalloff ?? COMBAT_TUNING.teslaChainFalloff
    const origin = shot.rayOrigin
    const direction = aimVector(shot.yaw, shot.pitch, { x: 0, y: 0, z: -1 })

    let primary = null
    let bestScore = -1

    for (const view of context.enemies) {
      if (view.dead) continue

      const ex = view.x - origin.x
      const ey = view.y + view.height * 0.5 - origin.y
      const ez = view.z - origin.z
      const distance = Math.hypot(ex, ey, ez)

      if (distance > range) continue

      const dot = (ex * direction.x + ey * direction.y + ez * direction.z) / (distance || 1)

      if (dot < COMBAT_TUNING.teslaConeDot) continue

      const score = dot * 2 - distance * 0.05

      if (score > bestScore) {
        bestScore = score
        primary = view
      }
    }

    if (!primary) {
      return { hit: false, killed: false, empty: true }
    }

    const beam = beamFor(shot)
    const hitList = [primary]
    let prev = primary
    let killed = false
    const prevPoint = { x: prev.x, y: prev.y + prev.height * 0.6, z: prev.z }

    const primaryTarget = primary.actor ?? primary
    const primaryResult = context.applyPayloads(shot.payload, {
      target: primaryTarget,
      point: { x: prevPoint.x, y: prevPoint.y, z: prevPoint.z },
      direction: { x: direction.x, y: direction.y, z: direction.z },
      amount: shot.damage,
      knockback: { x: direction.x, z: direction.z },
      source: shot.source,
      weaponId: shot.weaponId,
      damageType: "chain",
    })
    if (primaryResult.killed) killed = true
    if (primaryTarget.alive === false) primary.dead = true
    context.fx.beams.push({
      from: { x: shot.muzzle.x, y: shot.muzzle.y, z: shot.muzzle.z },
      to: { x: prevPoint.x, y: prevPoint.y, z: prevPoint.z },
      color: beam.color,
      life: beam.life ?? 0.16,
      thickness: config.primaryThickness ?? 0.07,
    })

    for (let c = 1; c < chain; c++) {
      let next = null
      let nearest = chainRange

      for (const view of context.enemies) {
        if (view.dead || hitList.includes(view)) continue

        const distance = Math.hypot(view.x - prev.x, view.z - prev.z)

        if (distance < nearest) {
          nearest = distance
          next = view
        }
      }

      if (!next) break

      hitList.push(next)
      const nextPoint = { x: next.x, y: next.y + next.height * 0.6, z: next.z }
      context.fx.beams.push({
        from: { x: prevPoint.x, y: prevPoint.y, z: prevPoint.z },
        to: { x: nextPoint.x, y: nextPoint.y, z: nextPoint.z },
        color: beam.color,
        life: beam.life ?? 0.16,
        thickness: config.chainThickness ?? 0.05,
      })
      const nextTarget = next.actor ?? next
      const result = context.applyPayloads(shot.payload, {
        target: nextTarget,
        point: nextPoint,
        direction: { x: direction.x, y: direction.y, z: direction.z },
        amount: shot.damage * Math.pow(chainFalloff, c),
        knockback: { x: direction.x, z: direction.z },
        source: shot.source,
        weaponId: shot.weaponId,
        damageType: "chain",
      })
      if (result.killed) killed = true
      if (nextTarget.alive === false) next.dead = true
      prev = next
      prevPoint.x = nextPoint.x
      prevPoint.y = nextPoint.y
      prevPoint.z = nextPoint.z
    }

    return { hit: true, killed }
  },
})

/** Built-in delivery capabilities, keyed by capability id. */
export const BUILTIN_DELIVERIES = Object.freeze({
  hitscan: hitscanDelivery,
  melee: meleeDelivery,
  projectile: projectileDelivery,
  "chain-lightning": chainLightningDelivery,
})
