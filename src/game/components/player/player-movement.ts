import { PLAYER_MOVEMENT } from '../../entities/player/player-state.ts'

/**
 * Movement capability owned by the player.
 *
 * It holds the player's own movement state and the transitions attached to it
 * (grounded state, jump chain, dash timers, super-jump forward boost). It
 * never reads input, never resolves collisions and never touches another
 * entity: `PlayerMovementSystem` and `PlayerPhysicsSystem` drive it.
 */
export class PlayerMovement {
  declare bobT: number
  declare walkPhase: number
  declare moving: boolean
  declare speedMultiplier: number
  declare airTime: number
  declare forwardBoostDir: any
  declare forwardBoost: any
  declare dashCooldown: any
  declare dashDir: any
  declare dashCd: any
  declare dashT: any
  declare slamming: any
  declare superUsed: any
  declare jumps: any
  declare onGround: any
  declare config: any
  declare breach: null
  declare sprintTime: number
  declare sprinting: boolean
  /**
   * @param {Partial<typeof PLAYER_MOVEMENT>} [config] Constant overrides
   *   (tests, future movement modifiers such as the reduced dash cooldown).
   */
  constructor(config: Partial<typeof PLAYER_MOVEMENT> = {}) {
    this.config = Object.freeze({ ...PLAYER_MOVEMENT, ...config })
    this.reset()
  }

  /**
   * Restore every per-run movement field to its initial value.
   */
  reset() {
    this.onGround = true
    this.jumps = 0
    this.superUsed = false
    this.slamming = false
    this.airTime = 0

    this.dashT = 0
    this.dashCd = 0
    this.dashDir = { x: 0, z: 0 }
    this.dashCooldown = this.config.dashCooldown

    this.forwardBoost = 0
    this.forwardBoostDir = { x: 0, z: -1 }

    this.sprinting = false
    /** Seconds sprinted without being stopped. */
    this.sprintTime = 0
    /** Shoulder charge in progress: `{ door, time, x, z }`, else null. */
    this.breach = null

    this.speedMultiplier = 1
    this.moving = false
    this.walkPhase = 0
    this.bobT = 0
  }

  /**
   * Advance the dash timers by `dt` seconds.
   *
   * @param {number} dt
   */
  tick(dt: number) {
    if (this.dashT > 0) this.dashT = Math.max(0, this.dashT - dt)
    if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - dt)
  }

  /** Whether a dash is currently moving the player. */
  get isDashing() {
    return this.dashT > 0
  }

  /** Whether a new dash may start. */
  get canDash() {
    return this.dashCd <= 0
  }

  /**
   * Start a dash in the normalized direction `(dx, dz)`.
   *
   * @param {number} dx
   * @param {number} dz
   */
  startDash(dx: number, dz: number) {
    this.dashDir.x = dx
    this.dashDir.z = dz
    this.dashT = this.config.dashDuration
    this.dashCd = this.dashCooldown
  }

  /**
   * First jump impulse state: leaves the ground and consumes the ground jump.
   */
  beginJump() {
    this.onGround = false
    this.jumps = 1
    this.superUsed = false
  }

  /**
   * Super-jump state: marks the second jump as used, arms the slam and stores
   * the forward boost direction (legacy `velF`, `velFx`, `velFz`).
   *
   * @param {number} dx
   * @param {number} dz
   */
  beginSuperJump(dx: number, dz: number) {
    this.superUsed = true
    this.jumps = 2
    this.slamming = true
    this.forwardBoost = this.config.superJumpForwardSpeed
    this.forwardBoostDir.x = dx
    this.forwardBoostDir.z = dz
  }

  /**
   * Landing state: back on the ground with both jumps restored.
   */
  markGrounded() {
    this.onGround = true
    this.jumps = 0
    this.superUsed = false
    this.airTime = 0
  }
}
