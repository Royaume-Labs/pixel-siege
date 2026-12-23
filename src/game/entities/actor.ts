import { StatusEffects } from '../components/status-effects.ts'
import type { EventEmitter } from '../core/event-bus.ts'
import { Entity, type EntityOptions } from './entity.ts'

/**
 * Facts emitted by every actor on the injected event bus.
 */
export const ACTOR_EVENTS = Object.freeze({
  HIT: 'actor-hit',
  KILLED: 'actor-killed',
})

/** Push applied to an actor for `t` seconds, in metres per second. */
export interface Knockback {
  x: number
  z: number
  t: number
}

/**
 * Who or what dealt damage: a structured source of the combat layer, the actor
 * responsible, or `null` for environmental damage. Actors never read it.
 */
export type ActorDamageSource = object | null

/** Payload of `actor-hit`. */
export interface ActorHitEvent {
  actor: Actor
  damage: number
  source: ActorDamageSource
}

/** Payload of `actor-killed`. */
export interface ActorKilledEvent {
  actor: Actor
  source: ActorDamageSource
}

export interface ActorOptions extends EntityOptions {
  /** Positive maximum health. */
  maxHp: number
  /** Event bus used to publish the actor facts. */
  events: EventEmitter
}

/**
 * Anything that lives in the world, can be hit and can die: the player,
 * enemies and any future actor.
 *
 * `isAttacked()` is the single damage pipeline of the game. Hitscan rays,
 * melee arcs, flamethrower rays, Tesla chains, rockets, explosions, enemy orbs,
 * enemy melee and environmental damage all end here, for the player and for
 * enemies alike. Score, loot, particles, sound, camera shake and HUD updates
 * are produced by the systems listening to `actor-hit` and `actor-killed`,
 * never by the actor itself.
 */
export class Actor extends Entity {
  declare maxHp: number
  declare hp: number
  /** Legacy knockback record, written by the combat layer for enemies. */
  declare knock: Knockback | null
  declare statusEffects: StatusEffects
  declare events: EventEmitter
  declare height: number
  declare radius: number
  constructor({ id, type, position, maxHp, events }: ActorOptions) {
    super({ id, type, position })

    if (!Number.isFinite(maxHp) || maxHp <= 0) {
      throw new RangeError('Actor maxHp must be a positive finite number')
    }
    if (!events || typeof events.emit !== 'function') {
      throw new TypeError('Actor requires an event bus with an emit method')
    }

    this.maxHp = maxHp
    this.hp = maxHp
    this.events = events
    /** Status effects applied to the actor (bindings, slows, stuns…). */
    this.statusEffects = new StatusEffects()
    this.knock = null
  }

  /**
   * Movement multiplier imposed by active status effects (`1` when free).
   */
  get movementScale(): number {
    return this.statusEffects ? this.statusEffects.movementScale : 1
  }

  /**
   * Apply damage already computed by the caller (rarity, falloff, difficulty,
   * enemy scaling, mods). The method never recomputes weapon formulas.
   *
   * Emits `actor-hit` with `{ actor, damage, source }` after the change and,
   * when health reaches zero, `actor-killed` with `{ actor, source }` exactly
   * once before `die()`.
   *
   * @param damage Non-negative damage after the caller's modifiers.
   *   Structured damage source created by the combat layer (see
   *   `weapons/damage.js`), or the actor responsible, `null` for
   *   environmental or unknown sources. Listeners read the attacker with
   *   `resolveDamageAttacker(source)`.
   * @returns Damage actually applied: `0` when the actor is dead,
   *   immune or the damage is zero.
   */
  isAttacked(damage: number, source: ActorDamageSource = null): number {
    if (!Number.isFinite(damage) || damage < 0) {
      throw new RangeError('Damage must be a non-negative finite number')
    }
    if (!this.alive || this.hp === 0 || damage === 0 || this.isImmune()) {
      return 0
    }

    const applied = Math.min(damage, this.hp)
    this.hp -= applied
    const lethal = this.hp === 0
    this.events.emit(ACTOR_EVENTS.HIT, { actor: this, damage: applied, source })

    if (lethal && this.alive) {
      this.events.emit(ACTOR_EVENTS.KILLED, { actor: this, source })
      this.die()
    }

    return applied
  }

  /**
   * Raise health, clamped to `maxHp`. A dead actor is never revived.
   *
   * @param amount Non-negative amount of health to restore.
   * @returns Health actually restored.
   */
  heal(amount: number): number {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError('Heal amount must be a non-negative finite number')
    }
    if (!this.alive || this.hp === 0) return 0

    const restored = Math.min(amount, this.maxHp - this.hp)
    this.hp += restored
    return restored
  }

  /**
   * Whether incoming damage is currently ignored. Subclasses override it with
   * their own rules (player invulnerability and shield, enemy spawn
   * protection); the base actor is never immune.
   */
  isImmune(): boolean {
    return false
  }

  /**
   * Single death path. Safe to call several times; the owner removes the
   * actor from its collection at the end of the frame.
   */
  die() {
    if (!this.alive) return
    this.alive = false
  }
}
