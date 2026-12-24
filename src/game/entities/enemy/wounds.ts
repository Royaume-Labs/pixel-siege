/*
 * Where a shot lands on a body and what it tears off. Pure rules: the view
 * only reads the resulting `Wounds`.
 */
import { WOUND_TUNING, type Anatomy } from '../../data/wounds.ts'
import type { Vector3Like } from '../entity.ts'

export type BodyZone = 'head' | 'torso' | 'armLeft' | 'armRight' | 'legs'

export interface WoundHit {
  zone: BodyZone
  /** Point in the body frame: `x` to its right, `y` up, it faces `-z`. */
  x: number
  y: number
  z: number
}

export interface Wounds {
  head: boolean
  armLeft: boolean
  armRight: boolean
  legs: boolean
  holes: { x: number; y: number; front: boolean }[]
  /** Damage taken by each limb. */
  taken: { armLeft: number; armRight: number; legs: number }
  /** Torso damage of the shot in progress. */
  burst: { shot: unknown; damage: number }
}

export interface Body {
  position: Vector3Like
  yaw: number
  height: number
  maxHp: number
  radius: number
}

export function createWounds(): Wounds {
  return {
    head: false,
    armLeft: false,
    armRight: false,
    legs: false,
    holes: [],
    taken: { armLeft: 0, armRight: 0, legs: 0 },
    burst: { shot: null, damage: 0 },
  }
}

/** Zone crossed by a shot, at its closest to the middle of the body. */
export function locateHit(
  body: Body,
  crawling: boolean,
  origin: Vector3Like,
  direction: Vector3Like,
  anatomy: Anatomy,
): WoundHit {
  const { position, yaw, height } = body
  const flat = direction.x * direction.x + direction.z * direction.z
  const t = flat
    ? ((position.x - origin.x) * direction.x +
        (position.z - origin.z) * direction.z) /
      flat
    : 0
  const dx = origin.x + direction.x * t - position.x
  const dz = origin.z + direction.z * t - position.z
  const x = dx * Math.cos(yaw) - dz * Math.sin(yaw)
  const z = dx * Math.sin(yaw) + dz * Math.cos(yaw)
  const y = origin.y + direction.y * t - position.y
  const level = y / height
  const found =
    anatomy.posture === 'low'
      ? lowZoneAt(x, level, z, body.radius)
      : zoneAt(x, level, direction, yaw, crawling)
  return { zone: existing(found, anatomy), x, y, z }
}

/** A shot at a part the body does not have lands on the torso. */
function existing(zone: BodyZone, { head, arms, legs }: Anatomy): BodyZone {
  if (zone === 'head') return head ? zone : 'torso'
  if (zone === 'legs') return legs ? zone : 'torso'
  if (zone === 'torso') return zone
  return arms ? zone : 'torso'
}

/** A body on all fours: the head sticks out in front, towards `-z`. */
function lowZoneAt(
  x: number,
  level: number,
  z: number,
  radius: number,
): BodyZone {
  const side = Math.abs(x)
  const inFront = z < -radius * 0.5 && level >= WOUND_TUNING.lowLegsBelow
  const onTop =
    level >= WOUND_TUNING.lowHeadFrom &&
    side < Math.max(WOUND_TUNING.headHalfWidth, radius * 0.45) &&
    z < 0.05
  if (inFront || onTop) return 'head'
  if (level < WOUND_TUNING.lowLegsBelow) return 'legs'
  if (side > radius * 0.6) return x > 0 ? 'armRight' : 'armLeft'
  return 'torso'
}

function zoneAt(
  x: number,
  level: number,
  direction: Vector3Like,
  yaw: number,
  crawling: boolean,
): BodyZone {
  const side = Math.abs(x)
  if (crawling) {
    // Lying down, the head is in front: a shot passing ahead of the middle.
    const across = direction.x * Math.cos(yaw) - direction.z * Math.sin(yaw)
    const high = level >= 0.5 && side < WOUND_TUNING.headHalfWidth
    if (high) return 'head'
    if (side > WOUND_TUNING.armFrom && Math.abs(across) < 0.7) {
      return x > 0 ? 'armRight' : 'armLeft'
    }
    return 'torso'
  }
  if (level >= WOUND_TUNING.headFrom && side < WOUND_TUNING.headHalfWidth) {
    return 'head'
  }
  if (level < WOUND_TUNING.legsBelow) return 'legs'
  if (side > WOUND_TUNING.armFrom) return x > 0 ? 'armRight' : 'armLeft'
  return 'torso'
}

export function damageFactor(zone: BodyZone) {
  const factors = WOUND_TUNING.damageFactor
  if (zone === 'armLeft' || zone === 'armRight') return factors.arm
  return factors[zone]
}

/**
 * Records `damage` on the zone of `hit`.
 *
 * @param shot Identity of the shot, shared by the pellets of one blast.
 * @returns `true` when the legs have just been lost.
 */
export function inflict(
  wounds: Wounds,
  body: Body,
  hit: WoundHit,
  damage: number,
  killed: boolean,
  shot: unknown,
) {
  const { zone } = hit
  if (zone === 'head') {
    if (killed) wounds.head = true
    return false
  }
  if (zone === 'torso') {
    const { burst } = wounds
    const before = burst.shot === shot ? burst.damage : 0
    burst.shot = shot
    burst.damage = before + damage
    const limit = body.maxHp * WOUND_TUNING.holeBreak
    if (
      before < limit &&
      burst.damage >= limit &&
      wounds.holes.length < WOUND_TUNING.maxHoles
    ) {
      wounds.holes.push({ x: hit.x, y: hit.y, front: hit.z <= 0 })
    }
    return false
  }
  wounds.taken[zone] += damage
  const share = zone === 'legs' ? WOUND_TUNING.legsBreak : WOUND_TUNING.armBreak
  if (wounds[zone] || wounds.taken[zone] < body.maxHp * share) return false
  wounds[zone] = true
  return zone === 'legs'
}
