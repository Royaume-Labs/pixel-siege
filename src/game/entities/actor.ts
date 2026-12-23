import { StatusEffects } from '../components/status-effects.ts'
import { Entity } from './entity.ts'

/**
 * Facts emitted by every actor on the injected event bus.
 */
export const ACTOR_EVENTS = Object.freeze({
  HIT: 'actor-hit',
  KILLED: 'actor-killed',
})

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
  declare alive: any
  declare maxHp: any
  declare hp: any
  declare knock: null
  declare statusEffects: StatusEffects
  declare events: {
    on: any; emit: (eventName: string, payload: unknown) => void 
}
  declare height: number
  declare radius: number
  /**
   * @param {object} options
   * @param {number} options.id
   * @param {string} options.type
   * @param {{ x: number, y: number, z: number }} [options.position]
   * @param {number} options.maxHp Positive maximum health.
   * @param {{ emit: (eventName: string, payload: unknown) => void }} options.events
   *   Event bus used to publish the actor facts.
   */
  constructor({ id, type, position, maxHp, events }: { id: number; type: string; position?: { x: number; y: number; z: number }; maxHp: number; events: { emit: (eventName: string, payload: unknown) => void } }) {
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
    /** Legacy knockback record, written by the combat layer for enemies. */
    this.knock = null
  }

  /**
   * Movement multiplier imposed by active status effects (`1` when free).
   *
   * @returns {number}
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
   * @param {number} damage Non-negative damage after the caller's modifiers.
   * @param {Actor | { attacker: Actor|null, weaponId?: string|null, rarity?: string|null, damageType?: string } | null} [source]
   *   Structured damage source created by the combat layer (see
   *   `weapons/damage.js`), or the actor responsible, `null` for
   *   environmental or unknown sources. Listeners read the attacker with
   *   `resolveDamageAttacker(source)`.
   * @returns {number} Damage actually applied: `0` when the actor is dead,
   *   immune or the damage is zero.
   */
  isAttacked(damage: number, source: Actor | { attacker: Actor | null; weaponId?: string | null; rarity?: string | null; damageType?: string } | null = null): number {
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
   * @param {number} amount Non-negative amount of health to restore.
   * @returns {number} Health actually restored.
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
   *
   * @returns {boolean}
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
