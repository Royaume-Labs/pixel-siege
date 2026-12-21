import { Actor } from '../actor.js'
import { PlayerMovement } from '../../components/player/player-movement.js'
import {
  PLAYER_ANIMATION_STATES,
  PLAYER_DIMENSIONS,
  PLAYER_EVENTS,
  PLAYER_LANDING_ANIMATION_TIME,
  PLAYER_MOVEMENT,
  PLAYER_VIEWS,
} from './player-state.js'

const VALID_VIEWS = new Set(Object.values(PLAYER_VIEWS))

function validateView(view) {
  if (!VALID_VIEWS.has(view)) {
    throw new RangeError(`Unknown player view: "${String(view)}"`)
  }
  return view
}

/**
 * Logical player: health, body, orientation, movement state and view state.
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
   * @param {PlayerMovement} [options.movement] Movement component override.
   */
  constructor({
    id = 1,
    position = { x: 0, y: 0, z: 0 },
    maxHp = PLAYER_MOVEMENT.maxHealth,
    events,
    yaw = Math.PI,
    pitch = 0,
    view = PLAYER_VIEWS.THIRD_PERSON,
    movement,
  } = {}) {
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

    this.radius = PLAYER_DIMENSIONS.radius
    this.height = PLAYER_DIMENSIONS.height
    this.vy = 0
    this.yaw = yaw
    this.pitch = pitch
    this.view = validateView(view)

    this.invuln = 0
    this.hurtT = 0
    this.recoil = 0
    this.shieldT = 0
    this.shieldCd = 0
    this.landingTimer = 0

    this.movement = movement ?? new PlayerMovement()
    /** Passive render holder handed by the render layer, `null` when none. */
    this.rig = null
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
  get animationState() {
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
   * timers, movement and death state. Keeps the id, dimensions and max health.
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
  } = {}) {
    this.position.x = position.x ?? 0
    this.position.y = position.y ?? 0
    this.position.z = position.z ?? 0
    this.feetY = this.position.y
    this.yaw = yaw
    this.pitch = pitch
    this.view = validateView(view)
    this.vy = 0
    this.alive = true
    this.hp = this.maxHp
    this.invuln = 0
    this.hurtT = 0
    this.recoil = 0
    this.shieldT = 0
    this.shieldCd = 0
    this.landingTimer = 0
    this.movement.reset()
  }

  /**
   * Switch between first-person and third-person view. Emits
   * `player-view-changed` with `{ player, view }`.
   *
   * @returns {string} The new view.
   */
  toggleView() {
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
   * The player ignores damage while dead, during dash invulnerability or
   * while the shield is active (legacy `hurtPlayer` early returns).
   *
   * @returns {boolean}
   */
  isImmune() {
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
    this.rig = null
    this.movement.reset()
    this.disposed = true
  }
}
