import type { EnemyDefinition } from '@/game/data/enemy-definition'
import { ENEMY_TUNING } from '@/game/data/enemy-tuning'
import { anatomyOf, WOUND_TUNING } from '@/game/data/wounds'
import { createWounds, damageFactor, inflict, isTorn, locateHit, type Wounds, type WoundHit } from '@/game/entities/enemy/wounds'
import { Actor, type ActorDamageSource } from '@/game/entities/actor'
import type { EventEmitter } from '@/game/core/event-bus'
import type { Vector3Like } from '@/game/entities/entity'
import type { SavedEnemy } from '@/shared/types/saved-run'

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
  yaw: number
  avoidDir: number
}

/** Parts torn off so far. */
const lost = (wounds: Wounds) => Object.values(wounds).filter((value) => value === true).length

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
  declare yaw: number
  declare avoidT: number
  declare avoidDir: number
  declare stuckT: number
  /** Id of the boss that called this enemy, `null` for the others. */
  declare summonedBy: number | null
  declare wounds: Wounds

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
    this.yaw = options.yaw
    this.avoidDir = options.avoidDir
    this.avoidT = 0
    this.stuckT = 0
    this.summonedBy = null
    this.spawnDuration = ENEMY_TUNING.spawnTime
    this.spawnT = this.spawnDuration
    this.state = 'spawning'
    this.wounds = createWounds()
  }

  /** Where a shot crosses the body, with its damage multiplier. */
  locateHit(origin: Vector3Like, direction: Vector3Like) {
    const anatomy = anatomyOf(this.kind)
    const { legs } = this.wounds
    const hit = locateHit(this, legs, origin, direction, anatomy)
    return {
      ...hit,
      factor: damageFactor(hit.zone),
    }
  }

  /** Records what a shot that dealt `damage` tears off. */
  wound(hit: WoundHit, damage: number, shot: unknown) {
    if (!(damage > 0)) return

    const killed = !this.alive
    const before = lost(this.wounds)
    const legless = inflict(this.wounds, this, hit, damage, killed, shot)

    if (lost(this.wounds) > before) {
      this.events.emit('enemy-dismembered', { position: this.position })
    }

    if (legless) {
      this.height *= WOUND_TUNING.crawlHeightFactor
      this.speed *= WOUND_TUNING.crawlSpeedFactor
    }
  }

  override isImmune() {
    return this.spawnT > ENEMY_TUNING.spawnProtection
  }

  /** A hit always removes at least one health point. */
  override isAttacked(damage: number, source: ActorDamageSource = null) {
    return super.isAttacked(damage > 0 ? Math.max(1, damage) : damage, source)
  }

  override die() {
    this.state = 'dead'
    super.die()
  }

  /** The enemy as a save keeps it; a subclass adds what is its own. */
  save(): SavedEnemy {
    const { x, y, z } = this.position
    const { wounds } = this

    return {
      id: this.id,
      kind: this.kind,
      x,
      y,
      z,
      yaw: this.yaw,
      hp: this.hp,
      maxHp: this.maxHp,
      speed: this.speed,
      damage: this.damage,
      height: this.height,
      spawnT: Math.max(0, this.spawnT),
      spawnDuration: this.spawnDuration,
      attackCd: this.attackCd,
      touchCd: this.touchCd,
      avoidT: this.avoidT,
      avoidDir: this.avoidDir,
      stuckT: this.stuckT,
      summonedBy: this.summonedBy,
      knock: this.knock ? { ...this.knock } : null,
      ...(isTorn(wounds) && {
        wounds: {
          head: wounds.head,
          armLeft: wounds.armLeft,
          armRight: wounds.armRight,
          legs: wounds.legs,
          holes: wounds.holes.map(({ x, y, front }) => ({ x, y, front })),
          taken: { ...wounds.taken },
        },
      }),
      seq: 0,
    }
  }

  /** Take the enemy up where a save left it, as one just spawned. */
  restore(saved: SavedEnemy) {
    const { x, y, z, wounds } = saved

    this.position.x = x
    this.position.y = y
    this.position.z = z
    this.yaw = saved.yaw
    this.maxHp = saved.maxHp
    this.hp = saved.hp
    this.speed = saved.speed
    this.damage = saved.damage
    this.height = saved.height
    this.spawnT = saved.spawnT
    this.spawnDuration = saved.spawnDuration
    this.attackCd = saved.attackCd
    this.touchCd = saved.touchCd
    this.avoidT = saved.avoidT
    this.avoidDir = saved.avoidDir
    this.stuckT = saved.stuckT
    this.summonedBy = saved.summonedBy
    this.knock = saved.knock ? { ...saved.knock } : null
    // The burst is that of the shot in progress: it died with the shot.
    this.wounds = wounds ? { ...createWounds(), ...wounds, holes: wounds.holes.map((hole) => ({ ...hole })), taken: { ...wounds.taken } } : createWounds()
    this.alive = true
    this.state = this.spawnT > 0 ? 'spawning' : 'moving'
  }
}
