/**
 * Built-in delivery capabilities.
 *
 * Contract (`CAPABILITY_KINDS.DELIVERY`):
 * `execute(context, config, shot) => { hit, killed, ... }`.
 *
 * A delivery only performs hit detection (rays, arcs, projectiles) and calls
 * the context to apply payloads, explosions, collider damage and FX requests.
 * It never writes actor state directly: gameplay effects always go through
 * `context.applyPayloads()`, which routes damage to `Actor.isAttacked`.
 *
 * Context provided by the combat system:
 * - `shooter`, `world` (`rayWorld`, `rayEnemies`), `enemies` (target views
 *   `{ actor, x, y, z, radius, height, dead }`), `colliders`, `random()`;
 * - `applyPayloads(payloads, hit)`, `explode(spec)`, `spawnProjectile(spec)`,
 *   `damageCollider(collider, damage, point, source)`;
 * - `fx` accumulator (`{ beams: [], particles: [] }`).
 */

import { LEGACY_COMBAT_TUNING } from '../../data/weapon-profiles.ts'

const MAX_RANGE = LEGACY_COMBAT_TUNING.maxRange
const PIERCE_STEP = LEGACY_COMBAT_TUNING.pierceStep
const PIERCE_MAX_ITERATIONS = LEGACY_COMBAT_TUNING.pierceMaxIterations

const DEFAULT_BEAM = Object.freeze({
  color: 0xffe9a8,
  life: 0.06,
  thickness: 0.035,
  pierceLife: 0.18,
  pierceThickness: 0.07,
})

const aimScratch = { x: 0, y: 0, z: -1 }
const TAU_DIVISOR = 0.5 // `(random() - 0.5) * 2 * spread`

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

/**
 * Legacy `aimDir(spread, out)`: random yaw and pitch offset inside the spread
 * cone, then normalized forward direction.
 *
 * @param {number} yaw
 * @param {number} pitch
 * @param {number} spread Radians; `0` gives the exact forward direction.
 * @param {() => number} random Gameplay RNG draw in `[0, 1)`.
 * @param {{ x: number, y: number, z: number }} out
 */
export function aimDirection(yaw: number, pitch: number, spread: number, random: () => number, out: { x: number; y: number; z: number } = aimScratch) {
  const offsetYaw = spread > 0 ? (random() - TAU_DIVISOR) * 2 * spread : 0
  const offsetPitch = spread > 0 ? (random() - TAU_DIVISOR) * 2 * spread : 0
  const y = yaw + offsetYaw
  const p = pitch + offsetPitch
  const cp = Math.cos(p)
  const dx = -Math.sin(y) * cp
  const dy = Math.sin(p)
  const dz = -Math.cos(y) * cp
  const length = Math.hypot(dx, dy, dz) || 1
  out.x = dx / length
  out.y = dy / length
  out.z = dz / length
  return out
}

function beamFor(shot: { beam: {}; pierce: number }) {
  const beam = shot.beam ?? {}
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
 * Legacy `handleWorldHit`: world impact FX, collider damage and the legacy
 * explosive rounds mod (world hits only, non-melee weapons).
 */
function handleWorldHit(context: { fx: { particles: { x: any; y: any; z: any; count: number; color: number; speed: number; life: number; gravity: number }[] }; damageCollider: (arg0: any, arg1: number, arg2: any, arg3: any) => void; explode: (arg0: { x: any; y: any; z: any; radius: any; damageEnemies: number; damagePlayer: number; damageWorld: any; source: any }) => void }, shot: { pellets: number; damage: number; source: any; explosiveRound: { radius: any; damageFactor: number; worldDamage: any } }, point: { x: any; y: any; z: any }, worldHit: { col: any }) {
  context.fx.particles.push({
    x: point.x,
    y: point.y,
    z: point.z,
    count: 5,
    color: 0xffd9a0,
    speed: 3,
    life: 0.28,
    gravity: 10,
  })
  const collider = worldHit.col
  if (collider && collider.destructible) {
    const factor = shot.pellets > 1 ? 0.5 : 1
    context.damageCollider(collider, shot.damage * factor, point, shot.source)
    if (collider.explosive) {
      context.damageCollider(collider, shot.damage * 0.5, point, shot.source)
    }
  }
  if (shot.explosiveRound) {
    context.explode({
      x: point.x,
      y: point.y,
      z: point.z,
      radius: shot.explosiveRound.radius,
      damageEnemies: shot.damage * shot.explosiveRound.damageFactor,
      damagePlayer: 0,
      damageWorld: shot.explosiveRound.worldDamage,
      source: shot.source,
    })
  }
}

/**
 * Legacy `castShot`: hitscan ray with pierce, multi-target hits, pellet
 * falloff and world impact handling.
 */
function castRay(context: { world: { rayWorld: (arg0: any, arg1: any, arg2: any, arg3: any, arg4: any, arg5: any, arg6: number, arg7: null) => any; rayEnemies: (arg0: any, arg1: any, arg2: any, arg3: any, arg4: any, arg5: any, arg6: any, arg7: any, arg8: any[]) => any }; enemies: any; applyPayloads: (arg0: any, arg1: { target: any; point: { x: any; y: any; z: any }; direction: { x: any; y: any; z: any }; amount: number; knockback: null; source: any; weaponId: any; damageType: any }) => any; fx: { particles: { x: any; y: any; z: any; count: number; color: number; speed: number; life: number; gravity: number }[] } }, shot: { rayOrigin: any; pierce: any; falloff: { maxDistance: number; minFactor: any }; payload: any; damage: number; source: any; weaponId: any; damageType: any }, direction: { x: any; y: any; z: any }) {
  const origin = shot.rayOrigin
  let travelled = 0
  let pierce = shot.pierce
  let hitEnemy = false
  let killed = false
  let resT = MAX_RANGE
  const hitList = []

  for (let iter = 0; iter < PIERCE_MAX_ITERATIONS; iter++) {
    const ox = origin.x + direction.x * (travelled + 0.01)
    const oy = origin.y + direction.y * (travelled + 0.01)
    const oz = origin.z + direction.z * (travelled + 0.01)
    const wr = context.world.rayWorld(
      ox,
      oy,
      oz,
      direction.x,
      direction.y,
      direction.z,
      MAX_RANGE - travelled,
      null,
    )
    const tw = wr ? wr.t + travelled : MAX_RANGE
    const er = context.world.rayEnemies(
      context.enemies,
      origin.x,
      origin.y,
      origin.z,
      direction.x,
      direction.y,
      direction.z,
      tw,
      hitList,
    )

    if (er) {
      const view = er.e
      const target = view.actor ?? view
      const falloff = shot.falloff
        ? clamp(1 - er.t / shot.falloff.maxDistance, shot.falloff.minFactor, 1)
        : 1
      const point = {
        x: origin.x + direction.x * er.t,
        y: origin.y + direction.y * er.t,
        z: origin.z + direction.z * er.t,
      }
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
      context.fx.particles.push({
        x: point.x,
        y: point.y,
        z: point.z,
        count: 6,
        color: 0xffe066,
        speed: 2,
        life: 0.3,
        gravity: 2,
      })
      hitList.push(view)
      travelled = er.t
      if (pierce > 0) {
        pierce -= 1
        travelled += PIERCE_STEP
        if (travelled >= MAX_RANGE) break
        continue
      }
      resT = er.t
      break
    }

    if (wr) {
      handleWorldHit(
        context,
        shot,
        {
          x: origin.x + direction.x * tw,
          y: origin.y + direction.y * tw,
          z: origin.z + direction.z * tw,
        },
        wr,
      )
    }
    resT = tw
    break
  }

  return { hitEnemy, killed, t: resT }
}

/** Legacy pistol / smg / shotgun / rifle / sniper / railgun / minigun / duals. */
export const hitscanDelivery = Object.freeze({
  execute(context: { random: () => number; fx: { beams: { from: { x: any; y: any; z: any }; to: { x: any; y: any; z: any }; color: any; life: any; thickness: any }[] } }, _config: any, shot: { pellets: any; yaw: number; pitch: number; spread: number; rayOrigin: { x: number; y: number; z: number }; muzzle: { x: any; y: any; z: any } }) {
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

/** Legacy `doMelee`: horizontal arc hit test with knockback and world damage. */
export const meleeDelivery = Object.freeze({
  execute(context: { shooter: any; enemies: any; applyPayloads: (arg0: any, arg1: { target: any; point: { x: any; y: any; z: any }; direction: { x: number; y: number; z: number }; amount: any; knockback: { x: number; z: number }; source: any; weaponId: any; damageType: string }) => any; colliders: any; damageCollider: (arg0: any, arg1: any, arg2: { x: number; y: number; z: number }, arg3: any) => void; fx: { beams: { from: { x: any; y: any; z: any }; to: { x: any; y: number; z: any }; color: any; life: any; thickness: any }[] } }, config: { range: any; arc: any }, shot: { stats: { melee: {} }; yaw: number; payload: any; damage: any; source: any; weaponId: any; muzzle: { x: any; y: any; z: any } }) {
    const shooter = context.shooter
    const melee = shot.stats.melee ?? {}
    const range = config.range ?? melee.range ?? 3.0
    const arc = config.arc ?? melee.arc ?? 1.3
    const fx = -Math.sin(shot.yaw)
    const fz = -Math.cos(shot.yaw)
    const cosArc = Math.cos(arc)
    let hit = false
    let killed = false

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
        point: {
          x: view.x,
          y: view.y + view.height * 0.5,
          z: view.z,
        },
        direction: { x: fx, y: 0, z: fz },
        amount: shot.damage,
        knockback: {
          x: ex / (distance || 1),
          z: ez / (distance || 1),
        },
        source: shot.source,
        weaponId: shot.weaponId,
        damageType: 'melee',
      })
      if (result.killed) killed = true
      if (target.alive === false) view.dead = true
    }

    for (const collider of context.colliders) {
      if (!collider.alive || !collider.destructible) continue
      const cx = (collider.minx + collider.maxx) / 2
      const cz = (collider.minz + collider.maxz) / 2
      const ex = cx - shooter.position.x
      const ez = cz - shooter.position.z
      const distance = Math.hypot(ex, ez)
      if (distance > range + LEGACY_COMBAT_TUNING.meleeWorldRangeBonus) continue
      if ((ex * fx + ez * fz) / (distance || 1) < cosArc) continue
      context.damageCollider(
        collider,
        shot.damage,
        { x: cx, y: 1.0, z: cz },
        shot.source,
      )
    }

    const bx = shooter.position.x + fx * 2
    const bz = shooter.position.z + fz * 2
    const beam = beamFor(shot)
    context.fx.beams.push({
      from: { x: shot.muzzle.x, y: shot.muzzle.y, z: shot.muzzle.z },
      to: { x: bx, y: 1.2, z: bz },
      color: beam.color,
      life: LEGACY_COMBAT_TUNING.meleeBeamLife,
      thickness: LEGACY_COMBAT_TUNING.meleeBeamThickness,
    })

    return { hit, killed }
  },
})

/** Legacy rocket launcher (and any explosive projectile weapon). */
export const projectileDelivery = Object.freeze({
  execute(context: { random: () => number; spawnProjectile: (arg0: { definitionId: any; x: any; y: any; z: any; vx: number; vy: number; vz: number; gravity: any; life: any; minY: any; worldMargin: any; hitWorld: boolean; hitEnemies: boolean; damage: number; payloads: any; source: any; weaponId: any }) => void }, config: { speed: number; gravity: number; life: number; damageMultiplier: number; inheritSpread: any; minY: any; worldMargin: any; hitWorld: boolean; hitEnemies: boolean }, shot: { spread: any; yaw: number; pitch: number; weaponId: any; muzzle: { x: any; y: any; z: any }; damage: number; payload: any; source: any }) {
    const speed = config.speed ?? 34
    const gravity = config.gravity ?? 2
    const life = config.life ?? 4
    const damageMultiplier = config.damageMultiplier ?? 1
    const spread = config.inheritSpread ? shot.spread : 0
    const direction = aimDirection(
      shot.yaw,
      shot.pitch,
      spread,
      context.random,
      { x: 0, y: 0, z: -1 },
    )

    context.spawnProjectile({
      definitionId: shot.weaponId,
      x: shot.muzzle.x,
      y: shot.muzzle.y,
      z: shot.muzzle.z,
      vx: direction.x * speed,
      vy: direction.y * speed,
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

/** Legacy `doFlamer`: three jittered short-range rays with cone damage. */
export const flameConeDelivery = Object.freeze({
  execute(context: { random: () => number; world: { rayWorld: (arg0: any, arg1: any, arg2: any, arg3: number, arg4: number, arg5: number, arg6: any, arg7: null) => any; rayEnemies: (arg0: any, arg1: any, arg2: any, arg3: any, arg4: number, arg5: number, arg6: number, arg7: any, arg8: null) => any }; enemies: any; applyPayloads: (arg0: any, arg1: { target: any; point: { x: any; y: any; z: any }; direction: { x: number; y: number; z: number }; amount: number; knockback: null; source: any; weaponId: any; damageType: string }) => any; damageCollider: (arg0: any, arg1: number, arg2: { x: any; y: any; z: any }, arg3: any) => void; fx: { particles: { x: any; y: any; z: any; count: number; color: number; speed: number; life: number; gravity: number }[] } }, config: { range: any; rays: number; spreadFactor: any }, shot: { stats: { flamer: {} }; spread: number; rayOrigin: any; yaw: number; pitch: number; payload: any; damage: number; source: any; weaponId: any }) {
    const flame = shot.stats.flamer ?? {}
    const range = config.range ?? flame.range ?? 9.5
    const rays = config.rays ?? 3
    const jitter = shot.spread * (config.spreadFactor ?? 1.6)
    const origin = shot.rayOrigin
    let hit = false
    let killed = false

    for (let i = 0; i < rays; i++) {
      const direction = aimDirection(
        shot.yaw,
        shot.pitch,
        jitter,
        context.random,
        { x: 0, y: 0, z: -1 },
      )
      const wr = context.world.rayWorld(
        origin.x,
        origin.y,
        origin.z,
        direction.x,
        direction.y,
        direction.z,
        range,
        null,
      )
      const tw = wr ? wr.t : range
      const er = context.world.rayEnemies(
        context.enemies,
        origin.x,
        origin.y,
        origin.z,
        direction.x,
        direction.y,
        direction.z,
        tw,
        null,
      )
      const end = er ? er.t : tw
      if (er) {
        const view = er.e
        const target = view.actor ?? view
        hit = true
        const result = context.applyPayloads(shot.payload, {
          target,
          point: {
            x: origin.x + direction.x * er.t,
            y: origin.y + direction.y * er.t,
            z: origin.z + direction.z * er.t,
          },
          direction: { x: direction.x, y: direction.y, z: direction.z },
          amount: shot.damage * LEGACY_COMBAT_TUNING.flamerEnemyDamageFactor,
          knockback: null,
          source: shot.source,
          weaponId: shot.weaponId,
          damageType: 'fire',
        })
        if (result.killed) killed = true
        if (target.alive === false) view.dead = true
      }
      if (wr && wr.col && wr.col.destructible) {
        context.damageCollider(
          wr.col,
          shot.damage * LEGACY_COMBAT_TUNING.flamerWorldDamageFactor,
          {
            x: origin.x + direction.x * tw,
            y: origin.y + direction.y * tw,
            z: origin.z + direction.z * tw,
          },
          shot.source,
        )
      }
      const t = end * 0.6
      context.fx.particles.push({
        x: origin.x + direction.x * t,
        y: origin.y + direction.y * t,
        z: origin.z + direction.z * t,
        count: 3,
        color: 0xff8a2e,
        speed: 4,
        life: 0.45,
        gravity: -2.5,
      })
    }

    return { hit, killed }
  },
})

/** Legacy `doTesla`: primary cone target, then chained jumps. */
export const chainLightningDelivery = Object.freeze({
  execute(context: { random: () => number; enemies: any; applyPayloads: (arg0: any, arg1: { target: any; point: { x: any; y: any; z: any } | { x: any; y: any; z: any }; direction: { x: number; y: number; z: number } | { x: number; y: number; z: number }; amount: any; knockback: { x: number; z: number } | { x: number; z: number }; source: any; weaponId: any; damageType: string }) => any; fx: { beams: { from: { x: any; y: any; z: any } | { x: any; y: any; z: any }; to: { x: any; y: any; z: any } | { x: any; y: any; z: any }; color: any; life: any; thickness: any }[] } }, config: { range: any; chain: any; chainRange: any; chainFalloff: any; primaryThickness: any; chainThickness: any }, shot: { stats: { tesla: {} }; rayOrigin: any; yaw: number; pitch: number; payload: any; damage: number; source: any; weaponId: any; muzzle: { x: any; y: any; z: any } }) {
    const tesla = shot.stats.tesla ?? {}
    const range = config.range ?? tesla.range ?? 11
    const chain = config.chain ?? tesla.chain ?? 4
    const chainRange = config.chainRange ?? LEGACY_COMBAT_TUNING.teslaChainRange
    const chainFalloff =
      config.chainFalloff ?? LEGACY_COMBAT_TUNING.teslaChainFalloff
    const origin = shot.rayOrigin
    const direction = aimDirection(shot.yaw, shot.pitch, 0, context.random, {
      x: 0,
      y: 0,
      z: -1,
    })

    let primary = null
    let bestScore = -1
    for (const view of context.enemies) {
      if (view.dead) continue
      const ex = view.x - origin.x
      const ey = view.y + view.height * 0.5 - origin.y
      const ez = view.z - origin.z
      const distance = Math.hypot(ex, ey, ez)
      if (distance > range) continue
      const dot =
        (ex * direction.x + ey * direction.y + ez * direction.z) /
        (distance || 1)
      if (dot < LEGACY_COMBAT_TUNING.teslaConeDot) continue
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
    const prevPoint = {
      x: prev.x,
      y: prev.y + prev.height * 0.6,
      z: prev.z,
    }

    const primaryTarget = primary.actor ?? primary
    const primaryResult = context.applyPayloads(shot.payload, {
      target: primaryTarget,
      point: { x: prevPoint.x, y: prevPoint.y, z: prevPoint.z },
      direction: { x: direction.x, y: direction.y, z: direction.z },
      amount: shot.damage,
      knockback: { x: direction.x, z: direction.z },
      source: shot.source,
      weaponId: shot.weaponId,
      damageType: 'chain',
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
      const nextPoint = {
        x: next.x,
        y: next.y + next.height * 0.6,
        z: next.z,
      }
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
        damageType: 'chain',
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
  'flame-cone': flameConeDelivery,
  'chain-lightning': chainLightningDelivery,
})
