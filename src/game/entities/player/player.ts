import { PLAYER_POSTURES } from '../../core/constants.ts'
import {
  CHARACTER_BODIES,
  DEFAULT_CHARACTER_BODY,
} from '../../data/character-bodies.ts'
import { DEFAULT_HAIR_DYE, HAIR_DYES } from '../../data/hair-dyes.ts'
import { Actor } from '../actor.ts'
import { PlayerMovement } from '../../components/player/player-movement.ts'
import { Weaponry } from '../../components/player/weaponry.ts'
import {
  PLAYER_ANIMATION_STATES,
  PLAYER_DIMENSIONS,
  PLAYER_EVENTS,
  PLAYER_LANDING_ANIMATION_TIME,
  PLAYER_MOVEMENT,
  PLAYER_VIEWS,
} from './player-state.ts'

const VALID_VIEWS = new Set(Object.values(PLAYER_VIEWS))
const VALID_POSTURES = new Set(Object.values(PLAYER_POSTURES))

function validateView(view: string) {
  if (!VALID_VIEWS.has(view)) {
    throw new RangeError(`Unknown player view: "${String(view)}"`)
  }
  return view
}

/**
 * Logical player: health, body, orientation, movement state, view state and
 * posture.
 *
 * `Player` is state and rules only. It never reads input, never moves itself,
 * never resolves collisions and never owns the camera: `InputSystem` produces
 * intentions, `PlayerMovementSystem` / `PlayerPhysicsSystem` apply them and
 * `CameraController` follows the resulting transform.
 *
 * `position.y` is the height of the feet (legacy `feetY`); `yaw` and `pitch`
 * are radians in the legacy convention (forward = `(-sin yaw, -cos yaw)`).
 * Health changes only go through `Actor.isAttacked()` and `Actor.heal()`.
 */
export class Player extends Actor {
  declare disposed: any
  declare landingTimer: number
  declare shieldCd: number
  declare shieldT: number
  declare recoil: number
  declare hurtT: number
  declare invuln: number
  declare vy: number
  declare pitch: number
  declare yaw: number
  declare movement: any
  declare posture: any
  declare view: any
  declare height: any
  declare radius: any
  declare hairDye: any
  declare body: any
  declare mods: never[]
  declare weaponry: Weaponry
  /**
   * @param {object} [options]
   * @param {number} [options.id] Run-unique id, defaults to `1`.
   * @param {{ x: number, y?: number, z: number }} [options.position] Feet
   *   position; omitted coordinates default to the world origin.
   * @param {number} [options.maxHp]
   * @param {{ emit: (eventName: string, payload: unknown) => void }} options.events
   * @param {number} [options.yaw] Initial yaw in radians (legacy `Math.PI`).
   * @param {number} [options.pitch] Initial pitch in radians.
   * @param {string} [options.view] One of `PLAYER_VIEWS`.
   * @param {string} [options.posture] One of `PLAYER_POSTURES`.
   * @param {PlayerMovement} [options.movement] Movement component override.
   * @param {string} [options.body] Id of a `CHARACTER_BODIES` entry.
   * @param {string} [options.hairDye] Id of a `HAIR_DYES` entry.
   */
  constructor({
    id = 1,
    position = { x: 0, y: 0, z: 0 },
    maxHp = PLAYER_MOVEMENT.maxHealth,
    events,
    yaw = Math.PI,
    pitch = 0,
    view = PLAYER_VIEWS.THIRD_PERSON,
    posture = PLAYER_POSTURES.STANDING,
    movement,
    body = DEFAULT_CHARACTER_BODY,
    hairDye = DEFAULT_HAIR_DYE,
  }: { id?: number; position?: { x: number; y?: number; z: number }; maxHp?: number; events: { emit: (eventName: string, payload: unknown) => void }; yaw?: number; pitch?: number; view?: string; posture?: string; movement?: PlayerMovement; body?: string; hairDye?: string } = {}) {
    if (!Object.hasOwn(CHARACTER_BODIES, body)) {
      throw new RangeError(`Unknown character body: "${body}"`)
    }
    if (!Object.hasOwn(HAIR_DYES, hairDye)) {
      throw new RangeError(`Unknown hair dye: "${hairDye}"`)
    }
    super({
      id,
      type: 'player',
      position: {
        x: position.x ?? 0,
        y: position.y ?? 0,
        z: position.z ?? 0,
      },
      maxHp,
      events,
    })

    /** Appearance only: every body has the same collider and stats. */
    this.body = body
    this.hairDye = hairDye
    this.radius = PLAYER_DIMENSIONS.radius
    this.height = PLAYER_DIMENSIONS.height
    this.vy = 0
    this.yaw = yaw
    this.pitch = pitch
    this.view = validateView(view)
    this.posture = PLAYER_POSTURES.STANDING
    this.setPosture(posture)

    this.invuln = 0
    this.hurtT = 0
    this.recoil = 0
    this.shieldT = 0
    this.shieldCd = 0
    this.landingTimer = 0

    this.movement = movement ?? new PlayerMovement()
    /** Weapon inventory and firing state (legacy `P.weapons`, `P.curW`…). */
    this.weaponry = new Weaponry()
    /** Active mod identifiers (legacy `G.mods`), owned by the run. */
    this.mods = []
    this.disposed = false
  }

  /** Height of the feet, alias of `position.y` (legacy `P.feetY`). */
  get feetY() {
    return this.position.y
  }

  set feetY(value) {
    this.position.y = value
  }

  /** Whether the player currently rests on a support. */
  get grounded() {
    return this.movement.onGround
  }

  set grounded(value) {
    this.movement.onGround = Boolean(value)
  }

  /** Whether the player moved on the last movement update. */
  get moving() {
    return this.movement.moving
  }

  set moving(value) {
    this.movement.moving = Boolean(value)
  }

  /** Locomotion cycle value read by the character representation. */
  get walkPhase() {
    return this.movement.walkPhase
  }

  set walkPhase(value) {
    this.movement.walkPhase = value
  }

  /** Camera bob clock read by the first-person representation. */
  get bobTime() {
    return this.movement.bobT
  }

  set bobTime(value) {
    this.movement.bobT = value
  }

  /** Camera view, alias of `view` kept for the character render layer. */
  get viewMode() {
    return this.view
  }

  set viewMode(mode) {
    this.setViewMode(mode)
  }

  /** Whether a dash is active. */
  get dashing() {
    return this.movement.isDashing
  }

  /** Whether the slam is armed (after a super-jump, before landing). */
  get slamming() {
    return this.movement.slamming
  }

  /**
   * Animation state label for the future animation layer. Returns `null` for
   * a dead player. Derived from movement state, never stored.
   *
   * @returns {string|null}
   */
  get animationState(): string | null {
    if (!this.alive) return null
    const movement = this.movement
    if (movement.isDashing) return PLAYER_ANIMATION_STATES.DASHING
    if (movement.slamming) return PLAYER_ANIMATION_STATES.SLAMMING
    if (!movement.onGround) {
      return this.vy > 0
        ? PLAYER_ANIMATION_STATES.JUMPING
        : PLAYER_ANIMATION_STATES.FALLING
    }
    if (this.landingTimer > 0) return PLAYER_ANIMATION_STATES.LANDING
    if (movement.moving) {
      return movement.speedMultiplier > 1
        ? PLAYER_ANIMATION_STATES.RUNNING
        : PLAYER_ANIMATION_STATES.WALKING
    }
    return PLAYER_ANIMATION_STATES.IDLE
  }

  /**
   * Reset the player for a new run: full health, spawn transform and cleared
   * timers, movement and death state. Keeps the id, dimensions, max health
   * and current view.
   *
   * @param {object} [options]
   * @param {{ x: number, y?: number, z: number }} [options.position]
   * @param {number} [options.yaw]
   * @param {number} [options.pitch]
   * @param {string} [options.view]
   */
  reset({
    position = { x: 0, y: 0, z: 0 },
    yaw = Math.PI,
    pitch = 0,
    view = this.view,
  }: { position?: { x: number; y?: number; z: number }; yaw?: number; pitch?: number; view?: string } = {}) {
    this.position.x = position.x ?? 0
    this.position.y = position.y ?? 0
    this.position.z = position.z ?? 0
    this.yaw = yaw
    this.pitch = pitch
    this.view = validateView(view)
    this.posture = PLAYER_POSTURES.STANDING
    this.vy = 0
    this.alive = true
    this.hp = this.maxHp
    this.invuln = 0
    this.hurtT = 0
    this.recoil = 0
    this.shieldT = 0
    this.shieldCd = 0
    this.landingTimer = 0
    this.mods = []
    this.statusEffects.clear()
    this.knock = null
    this.movement.reset()
    this.weaponry.reset()
  }

  /**
   * Select the camera view.
   *
   * @param {string} mode One of `PLAYER_VIEWS`.
   */
  setViewMode(mode: string) {
    this.view = validateView(mode)
  }

  /**
   * Whether the camera and the character representation are in first-person
   * mode. A dead player always uses the first-person view, as in the legacy
   * `updateCamera` (`G.view === 0 || P.dead`).
   *
   * @returns {boolean}
   */
  isFirstPersonView(): boolean {
    return this.view === PLAYER_VIEWS.FIRST_PERSON || !this.alive
  }

  /**
   * Switch between first-person and third-person view. Emits
   * `player-view-changed` with `{ player, view }`.
   *
   * @returns {string} The new view.
   */
  toggleView(): string {
    this.view =
      this.view === PLAYER_VIEWS.FIRST_PERSON
        ? PLAYER_VIEWS.THIRD_PERSON
        : PLAYER_VIEWS.FIRST_PERSON
    this.events.emit(PLAYER_EVENTS.VIEW_CHANGED, {
      player: this,
      view: this.view,
    })
    return this.view
  }

  /**
   * Set the posture the character representation must follow.
   *
   * @param {string} posture One of `PLAYER_POSTURES`.
   */
  setPosture(posture: string) {
    if (!VALID_POSTURES.has(posture)) {
      throw new RangeError(`Unknown player posture: "${String(posture)}"`)
    }
    this.posture = posture
  }

  /**
   * The player ignores damage while dead, during dash invulnerability or
   * while the shield is active (legacy `hurtPlayer` early returns).
   *
   * @returns {boolean}
   */
  isImmune(): boolean {
    return !this.alive || this.invuln > 0 || this.shieldT > 0
  }

  /**
   * Single death path (called by `Actor.isAttacked` or the end-run pipeline).
   * Stops vertical speed, dash and slam state.
   */
  die() {
    if (!this.alive) return
    super.die()
    this.vy = 0
    this.movement.slamming = false
    this.movement.dashT = 0
    this.movement.forwardBoost = 0
  }

  /**
   * Mark the transient landing animation state. Called by the physics system
   * when the player touches a support.
   */
  markLanded() {
    this.landingTimer = PLAYER_LANDING_ANIMATION_TIME
  }

  /**
   * Release the player-owned references. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    this.alive = false
    this.movement.reset()
    this.weaponry.reset()
    this.statusEffects.clear()
    this.disposed = true
  }
}
