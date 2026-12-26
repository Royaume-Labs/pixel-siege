import type { SoldierLook } from '../../data/wardrobe.ts'
import { PLAYER_POSTURES } from '../../core/constants.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import {
  CHARACTER_BODIES,
  DEFAULT_CHARACTER_BODY,
} from '../../data/character-bodies.ts'
import { DEFAULT_HAIR_DYE, HAIR_DYES } from '../../data/hair-dyes.ts'
import { ACTOR_EVENTS, Actor, type ActorDamageSource } from '../actor.ts'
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

export type PlayerView = (typeof PLAYER_VIEWS)[keyof typeof PLAYER_VIEWS]
export type PlayerPosture =
  (typeof PLAYER_POSTURES)[keyof typeof PLAYER_POSTURES]
export type PlayerAnimationState =
  (typeof PLAYER_ANIMATION_STATES)[keyof typeof PLAYER_ANIMATION_STATES]

export interface PlayerSpawn {
  /** Feet position; omitted coordinates default to the world origin. */
  position?: { x: number; y?: number; z: number }
  /** Initial yaw in radians (legacy `Math.PI`). */
  yaw?: number
  /** Initial pitch in radians. */
  pitch?: number
  view?: PlayerView
}

export interface PlayerOptions extends PlayerSpawn {
  /** Run-unique id, defaults to `1`. */
  id?: number
  maxHp?: number
  events: EventEmitter
  posture?: PlayerPosture
  /** Movement component override. */
  movement?: PlayerMovement
  /** Id of a `CHARACTER_BODIES` entry. */
  body?: string
  /** Id of a `HAIR_DYES` entry. */
  hairDye?: string
}

/** Most shield points a player carries. */
export const MAX_GUARD = 100
/** Times a player gets back up in one wave before being out. */
export const SECOND_WINDS = 3
/** Seconds of immunity after getting back up. */
export const REVIVE_GRACE = 2.5

const VALID_VIEWS: ReadonlySet<string> = new Set(Object.values(PLAYER_VIEWS))
const VALID_POSTURES: ReadonlySet<string> = new Set(
  Object.values(PLAYER_POSTURES),
)

function validateView(view: PlayerView) {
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
  declare disposed: boolean
  declare landingTimer: number
  declare shieldCd: number
  declare shieldT: number
  /** Points of the shield, lost before health. */
  declare guard: number
  /** Second winds left in this wave. */
  declare winds: number
  declare recoil: number
  /** Way the last shot kicked: up or down, and how far to the side. */
  declare recoilUp: number
  declare recoilSide: number
  declare hurtT: number
  declare invuln: number
  declare vy: number
  declare pitch: number
  declare yaw: number
  declare movement: PlayerMovement
  declare posture: PlayerPosture
  declare view: PlayerView
  /** Looking through a scope, which puts the camera at the eye. */
  declare scoped: boolean
  declare hairDye: string
  /** Ids of the equipment worn, and the camouflage of the pieces. */
  outfit: readonly string[] = []
  camo = ''
  /** What its soldier wears; replaced, never changed in place. */
  look: SoldierLook = {}
  /** Gesture being made: its clip and the seconds it has left. */
  gesture: { clip: string; left: number } | null = null
  /**
   * What its weapon is doing, for those who watch it: counters only grow, so
   * a shot or a reload is seen even between two messages.
   */
  handling = { shots: 0, reloads: 0, reloadSeconds: 0, aiming: false }
  /** For a stand-in: what its machine says it carries, as sent. */
  kit: string | null = null
  declare body: string
  declare mods: string[]
  /** Grenades and medkits carried. */
  supplies = { grenade: 0, medkit: 0 }
  declare weaponry: Weaponry
  constructor(
    {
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
      // `events` is required: the empty default only lets `Actor` reject it.
    }: PlayerOptions = {} as PlayerOptions,
  ) {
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
    this.scoped = false
    this.view = validateView(view)
    this.posture = PLAYER_POSTURES.STANDING
    this.setPosture(posture)

    this.invuln = 0
    this.hurtT = 0
    this.recoil = 0
    this.recoilUp = 1
    this.recoilSide = 0
    this.shieldT = 0
    this.shieldCd = 0
    this.guard = 0
    this.winds = SECOND_WINDS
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
   */
  /** Thrown by a blow: back by `(x, z)` metres, up at `launch` m/s. */
  shove(x: number, z: number, launch: number) {
    this.position.x += x
    this.position.z += z
    if (launch <= 0) return
    this.vy = launch
    this.movement.onGround = false
  }

  get animationState(): PlayerAnimationState | null {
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
   */
  reset({
    position = { x: 0, y: 0, z: 0 },
    yaw = Math.PI,
    pitch = 0,
    view = this.view,
  }: PlayerSpawn = {}) {
    this.position.x = position.x ?? 0
    this.position.y = position.y ?? 0
    this.position.z = position.z ?? 0
    this.yaw = yaw
    this.pitch = pitch
    this.scoped = false
    this.view = validateView(view)
    this.posture = PLAYER_POSTURES.STANDING
    this.vy = 0
    this.alive = true
    this.hp = this.maxHp
    this.invuln = 0
    this.hurtT = 0
    this.recoil = 0
    this.recoilUp = 1
    this.recoilSide = 0
    this.shieldT = 0
    this.shieldCd = 0
    this.guard = 0
    this.winds = SECOND_WINDS
    this.landingTimer = 0
    this.mods = []
    this.statusEffects.clear()
    this.knock = null
    this.movement.reset()
    this.weaponry.reset()
  }

  /** Dead with nothing left to get back up with. */
  get out() {
    return !this.alive && this.winds <= 0
  }

  /**
   * Get back up where the player fell, at the cost of one second wind. What
   * they carry stays theirs.
   *
   * @returns False for a player who is standing or out.
   */
  revive() {
    if (this.alive || this.winds <= 0) return false
    this.winds--
    this.alive = true
    this.hp = this.maxHp
    this.invuln = REVIVE_GRACE
    this.hurtT = 0
    this.statusEffects.clear()
    this.knock = null
    return true
  }

  /**
   * Select the camera view.
   *
   * @param mode One of `PLAYER_VIEWS`.
   */
  setViewMode(mode: PlayerView) {
    this.view = validateView(mode)
  }

  /**
   * Whether the camera and the character representation are in first-person
   * mode. A dead player always uses the first-person view, as in the legacy
   * `updateCamera` (`G.view === 0 || P.dead`). A scope is looked through from
   * the eye, whatever view was chosen.
   */
  isFirstPersonView(): boolean {
    return this.view === PLAYER_VIEWS.FIRST_PERSON || this.scoped || !this.alive
  }

  /**
   * Switch between first-person and third-person view. Emits
   * `player-view-changed` with `{ player, view }`.
   *
   * @returns The new view.
   */
  toggleView(): PlayerView {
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
   * @param posture One of `PLAYER_POSTURES`.
   */
  setPosture(posture: PlayerPosture) {
    if (!VALID_POSTURES.has(posture)) {
      throw new RangeError(`Unknown player posture: "${String(posture)}"`)
    }
    this.posture = posture
  }

  /** Add shield points, up to `MAX_GUARD`. */
  addGuard(amount: number) {
    if (this.alive) this.guard = Math.min(MAX_GUARD, this.guard + amount)
  }

  /**
   * The shield takes the damage first; what it cannot take reaches health.
   * Emits `player-shield-broken` when the last point goes.
   */
  isAttacked(damage: number, source: ActorDamageSource = null): number {
    if (this.guard <= 0 || damage <= 0 || this.isImmune()) {
      return super.isAttacked(damage, source)
    }
    const absorbed = Math.min(this.guard, damage)
    this.guard -= absorbed
    if (this.guard <= 0) {
      this.events.emit(PLAYER_EVENTS.SHIELD_BROKEN, { player: this })
    }
    if (damage > absorbed) {
      return absorbed + super.isAttacked(damage - absorbed, source)
    }
    this.events.emit(ACTOR_EVENTS.HIT, {
      actor: this,
      damage: absorbed,
      source,
    })
    return absorbed
  }

  /**
   * The player ignores damage while dead, during dash invulnerability or
   * while the shield is active (legacy `hurtPlayer` early returns).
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
