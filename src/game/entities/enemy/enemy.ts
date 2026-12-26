import type { EnemyDefinition } from '../../data/enemies.ts'
import { ENEMY_TUNING } from '../../data/enemy-behaviour-profiles.ts'
import { anatomyOf, WOUND_TUNING } from '../../data/wounds.ts'
import {
  createWounds,
  damageFactor,
  inflict,
  locateHit,
  type Wounds,
  type WoundHit,
} from './wounds.ts'
import { Actor, type ActorDamageSource } from '../actor.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type { Vector3Like } from '../entity.ts'

export type EnemyState = 'spawning' | 'moving' | 'holding' | 'dead'

export interface EnemyOptions {
  id: number
  kind: string
  definition: EnemyDefinition
  /** Behaviour ids, in execution order. */
  behaviours: readonly string[]
  events: EventEmitter
  position: Vector3Like
  /** Stats already scaled by difficulty and wave. */
  maxHp: number
  speed: number
  damage: number
  attackCd: number
  fireCd: number
  yaw: number
  /** `1` or `-1`. */
  strafe: number
  strafeT: number
  avoidDir: number
  /** Offset of the hover swing. */
  phase: number
}

/** Parts torn off so far. */
const lost = (wounds: Wounds) =>
  Object.values(wounds).filter((value) => value === true).length

/**
 * Runtime state of one enemy. Definitions stay frozen; behaviour lives in the
 * enemy system, which is the only writer of these fields besides the combat
 * layer (`knock`).
 */
export class Enemy extends Actor {
  declare kind: string
  declare definition: EnemyDefinition
  declare behaviours: readonly string[]
  declare state: EnemyState
  declare speed: number
  declare damage: number
  declare spawnT: number
  /** Length of the entrance `spawnT` counts down. */
  declare spawnDuration: number
  declare attackCd: number
  /** Seconds before running into it can hurt again. */
  touchCd = 0
  declare fireCd: number
  declare yaw: number
  declare strafe: number
  declare strafeT: number
  declare avoidT: number
  declare avoidDir: number
  declare stuckT: number
  declare phase: number
  /** Id of the boss that called this enemy, `null` for the others. */
  declare summonedBy: number | null
  /** `null` when this kind cannot be taken apart. */
  declare wounds: Wounds | null

  constructor(options: EnemyOptions) {
    const { id, position, maxHp, events, definition } = options
    super({ id, type: 'enemy', position, maxHp, events })
    this.kind = options.kind
    this.definition = definition
    this.behaviours = options.behaviours
    this.radius = definition.radius
    this.height = definition.height
    this.speed = options.speed
    this.damage = options.damage
    this.attackCd = options.attackCd
    this.fireCd = options.fireCd
    this.yaw = options.yaw
    this.strafe = options.strafe
    this.strafeT = options.strafeT
    this.avoidDir = options.avoidDir
    this.avoidT = 0
    this.stuckT = 0
    this.phase = options.phase
    this.summonedBy = null
    this.spawnDuration = ENEMY_TUNING.spawnTime
    this.spawnT = this.spawnDuration
    this.state = 'spawning'
    this.wounds = anatomyOf(options.kind) ? createWounds() : null
  }

  /** Where a shot crosses the body, with its damage multiplier. */
  locateHit(origin: Vector3Like, direction: Vector3Like) {
    const anatomy = anatomyOf(this.kind)
    if (!this.wounds || !anatomy) return null
    const { legs } = this.wounds
    const hit = locateHit(this, legs, origin, direction, anatomy)
    return { ...hit, factor: damageFactor(hit.zone) }
  }

  /** Records what a shot that dealt `damage` tears off. */
  wound(hit: WoundHit, damage: number, shot: unknown) {
    if (!this.wounds || !(damage > 0)) return
    const killed = !this.alive
    const before = lost(this.wounds)
    const legless = inflict(this.wounds, this, hit, damage, killed, shot)
    if (lost(this.wounds) > before) {
      this.events.emit('enemy-dismembered', { position: this.position })
    }
    // A flying body does not come down for losing its legs.
    if (legless && anatomyOf(this.kind)?.posture !== 'flying') {
      this.height *= WOUND_TUNING.crawlHeightFactor
      this.speed *= WOUND_TUNING.crawlSpeedFactor
    }
  }

  override isImmune() {
    return this.spawnT > ENEMY_TUNING.spawnProtection
  }

  /** Legacy `damageEnemy`: a hit always removes at least one health point. */
  override isAttacked(damage: number, source: ActorDamageSource = null) {
    return super.isAttacked(damage > 0 ? Math.max(1, damage) : damage, source)
  }

  override die() {
    this.state = 'dead'
    super.die()
  }
}
