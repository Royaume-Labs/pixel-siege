import { PLAYER_MOVEMENT } from "@/game/entities/player/player-state"

/** Movement constants, `PLAYER_MOVEMENT` by default. */
export type PlayerMovementConfig = { [Key in keyof typeof PLAYER_MOVEMENT]: number }

export type EvadeKind = "roll-forward" | "roll-backward" | "slide" | "slide-left" | "slide-right"

/** Roll or side slide in progress, `(x, z)` being its direction. */
export interface Evade {
  kind: EvadeKind
  time: number
  duration: number
  /** Top speed, when carried above the usual one of its kind. */
  speed?: number
  x: number
  z: number
}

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
  declare forwardBoostDir: {
    x: number
    z: number
  }
  declare forwardBoost: number
  declare dashDir: {
    x: number
    z: number
  }
  declare dashCd: number
  declare dashT: number
  declare slamming: boolean
  declare superUsed: boolean
  declare jumps: number
  declare onGround: boolean
  declare config: Readonly<PlayerMovementConfig>
  declare sprintTime: number
  declare sprinting: boolean
  /** The boost key was pressed while recharging: no sprint from that hold. */
  declare sprintLocked: boolean
  /** Endurance left, up to `staminaMax`. */
  declare stamina: number
  /** Seconds since endurance was last spent: the refill waits for the delay. */
  declare staminaIdle: number
  /** The bar ran dry: sprinting takes a share of endurance back first. */
  declare winded: boolean
  declare velocity: {
    x: number
    z: number
  }
  declare evade: Evade | null
  declare evadeCd: number
  /** The last grounded frame went up the relief. */
  declare uphill: boolean
  /** Seconds since the run started, to date the taps. */
  declare clock: number
  declare lastTaps: Map<EvadeKind, number>
  /**
   * @param config Values to use instead of the ones of `PLAYER_MOVEMENT`.
   */
  constructor(config: Partial<PlayerMovementConfig> = {}) {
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

    this.forwardBoost = 0
    this.forwardBoostDir = { x: 0, z: -1 }

    this.sprinting = false
    this.sprintLocked = false
    /** Seconds sprinted without being stopped. */
    this.sprintTime = 0
    this.stamina = this.config.staminaMax
    this.staminaIdle = this.config.staminaRegenDelay
    this.winded = false
    /** Shoulder charge in progress: `{ door, time, x, z }`, else null. */

    this.velocity = { x: 0, z: 0 }
    this.evade = null
    this.evadeCd = 0
    this.uphill = false
    this.clock = 0
    this.lastTaps = new Map()

    this.speedMultiplier = 1
    this.moving = false
    this.walkPhase = 0
    this.bobT = 0
  }

  /**
   * Advance the dash timers by `dt` seconds.
   */
  tick(dt: number) {
    this.clock += dt
    if (this.evadeCd > 0) this.evadeCd = Math.max(0, this.evadeCd - dt)

    if (this.evade && (this.evade.time += dt) >= this.evade.duration) {
      this.evade = null
      this.evadeCd = this.config.evadeCooldown
    }

    if (this.dashT > 0) this.dashT = Math.max(0, this.dashT - dt)
    if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - dt)

    // Rest gives endurance back, once the delay after the last spend has passed.
    this.staminaIdle += dt

    if (this.staminaIdle < this.config.staminaRegenDelay) return

    this.stamina = Math.min(this.config.staminaMax, this.stamina + this.config.staminaRegen * dt)
    if (this.winded && this.stamina >= this.config.sprintStaminaMin) this.winded = false
  }

  /** Whether a sprint may go on: a winded player waits for a share of endurance back. */
  get canSprint() {
    return this.winded ? this.stamina >= this.config.sprintStaminaMin : this.stamina > 0
  }

  /** Whether the jump in the air is still to come: the super-jump. */
  get superJumpLeft() {
    return this.jumps === 1 && !this.superUsed
  }

  /** Endurance a sprint burns over `dt`: a bar run dry leaves the player winded. */
  drainStamina(dt: number) {
    this.stamina = Math.max(0, this.stamina - this.config.sprintStamina * dt)
    this.staminaIdle = 0
    if (this.stamina <= 0) this.winded = true
  }

  /** Spends `cost` endurance when it is there. @returns False, and spends nothing, when it is not. */
  spendStamina(cost: number) {
    if (this.stamina < cost) return false

    this.stamina = Math.max(0, this.stamina - cost)
    this.staminaIdle = 0
    if (this.stamina <= 0) this.winded = true
    return true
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
   * Start a dash in the normalized direction `(dx, dz)`; `cooldown` is the
   * seconds before the next one, as the mods of the player make it.
   */
  startDash(dx: number, dz: number, cooldown: number) {
    this.dashDir.x = dx
    this.dashDir.z = dz
    this.dashT = this.config.dashDuration
    this.dashCd = cooldown
  }

  /** Whether a new roll or side slide may start. */
  get canEvade() {
    return !this.evade && this.evadeCd <= 0
  }

  /**
   * Start a roll or a side slide in the normalized direction `(x, z)`.
   */
  startEvade(kind: EvadeKind, x: number, z: number, speed?: number) {
    const duration = kind.startsWith("roll") ? this.config.rollDuration : kind === "slide" ? this.config.groundSlideDuration : this.config.slideDuration
    this.evade = { kind, time: 0, duration, x, z }
    if (speed !== undefined) this.evade.speed = speed
  }

  /**
   * Head for the ground velocity `(x, z)` within the acceleration limits.
   * Speed earned above it (a slide) bleeds off slowly while a direction is
   * held, and not at all in the air: that is what a slide jump carries.
   */
  accelerate(x: number, z: number, dt: number) {
    const { velocity, config } = this
    const wanted = Math.hypot(x, z)
    const speed = Math.hypot(velocity.x, velocity.z)
    let tx = x
    let tz = z

    if (speed > wanted && (!this.onGround || wanted > 0)) {
      const kept = this.onGround ? Math.max(wanted, speed - config.overspeedDecay * dt) : speed
      const from = wanted > 0 ? wanted : speed
      tx = ((wanted > 0 ? x : velocity.x) / from) * kept
      tz = ((wanted > 0 ? z : velocity.z) / from) * kept
    }

    const rate = x || z ? config.acceleration : config.deceleration
    const dx = tx - velocity.x
    const dz = tz - velocity.z
    const gap = Math.hypot(dx, dz)
    const step = gap > rate * dt ? (rate * dt) / gap : 1
    velocity.x += dx * step
    velocity.z += dz * step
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
   * the forward boost direction.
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
