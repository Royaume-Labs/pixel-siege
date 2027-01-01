import type { SoldierLook } from "@/game/data/wardrobe"
import { MOD_EFFECTS } from "@/game/data/mods"
import { PLAYER_POSTURES } from "@/game/core/constants"
import type { EventEmitter } from "@/game/core/event-bus"
import { ACTOR_EVENTS, Actor, type ActorDamageSource } from "@/game/entities/actor"
import { PlayerMovement } from "@/game/components/player/player-movement"
import { Weaponry } from "@/game/components/player/weaponry"
import { modLevel } from "@/game/weapons/weapon-modifiers"
import type { SavedPlayer } from "@/shared/types/saved-run"
import { PLAYER_DIMENSIONS, PLAYER_EVENTS, PLAYER_LANDING_ANIMATION_TIME, PLAYER_MOVEMENT, PLAYER_VIEWS } from "@/game/entities/player/player-state"

export type PlayerView = (typeof PLAYER_VIEWS)[keyof typeof PLAYER_VIEWS]
export type PlayerPosture = (typeof PLAYER_POSTURES)[keyof typeof PLAYER_POSTURES]

export interface PlayerSpawn {
  /** Feet position; omitted coordinates default to the world origin. */
  position?: {
    x: number
    y?: number
    z: number
  }
  /** Initial yaw in radians. */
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
}

/** Most shield points a player carries. */
export const MAX_GUARD = 100
/** Second winds a run starts with: none. The first is bought when the player falls. */
export const SECOND_WINDS = 0
/** Second winds a run holds at most: one, bought. */
export const MAX_SECOND_WINDS = 1
/** Seconds of immunity after getting back up: time to step out of the crowd. */
export const REVIVE_GRACE = 5

/** Seconds of immunity on getting back up: the grace of every second wind, and what Dernier souffle adds past its first level. */
export const reviveImmunity = (mods: readonly string[]) => REVIVE_GRACE + MOD_EFFECTS.laststand.immunity * Math.max(0, modLevel(mods, "laststand") - 1)

const VALID_VIEWS: ReadonlySet<string> = new Set(Object.values(PLAYER_VIEWS))
const VALID_POSTURES: ReadonlySet<string> = new Set(Object.values(PLAYER_POSTURES))

const validateView = (view: PlayerView) => {
  if (!VALID_VIEWS.has(view)) {
    throw new RangeError(`Unknown player view: "${String(view)}"`)
  }

  return view
}

/**
 * The player: health, body, orientation, movement, view and posture.
 *
 * It is state and rules only: `InputSystem` produces intentions, the movement and
 * physics systems apply them and `CameraController` follows the result.
 *
 * `position.y` is the height of the feet; `yaw` and `pitch` are radians, forward
 * being `(-sin yaw, -cos yaw)`. Health only changes through `isAttacked()` and
 * `heal()`.
 */
export class Player extends Actor {
  declare disposed: boolean
  declare landingTimer: number
  declare shieldCd: number
  declare shieldT: number
  /** Points of the shield, lost before health. */
  declare guard: number
  /** Second winds left in the run. */
  declare winds: number
  /** Down with nothing left, while a second chance is still to be decided of. */
  pending = false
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
  /** What its soldier wears; replaced, never changed in place. */
  look: SoldierLook = {}
  /** Gesture being made: its clip and the seconds it has left. */
  gesture: {
    clip: string
    left: number
  } | null = null
  /**
   * What its weapon is doing, for those who watch it: counters only grow, so
   * a shot or a reload is seen even between two messages.
   */
  handling = { shots: 0, reloads: 0, reloadSeconds: 0, aiming: false }
  /** For a stand-in: what its machine says it carries, as sent. */
  kit: string | null = null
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
      // `events` is required: the empty default only lets `Actor` reject it.
    }: PlayerOptions = {} as PlayerOptions,
  ) {
    super({
      id,
      type: "player",
      position: { x: position.x ?? 0, y: position.y ?? 0, z: position.z ?? 0 },
      maxHp,
      events,
    })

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
    /** Weapon inventory and firing state. */
    this.weaponry = new Weaponry()
    /** Active mod identifiers, owned by the run. */
    this.mods = []
    this.disposed = false
  }

  /** Height of the feet, alias of `position.y`. */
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

  /** Thrown by a blow: back by `(x, z)` metres, up at `launch` m/s. */
  shove(x: number, z: number, launch: number) {
    this.position.x += x
    this.position.z += z

    if (launch <= 0) return

    this.vy = launch
    this.movement.onGround = false
  }

  /**
   * Reset the player for a new run: full health, spawn transform and cleared
   * timers, movement and death state. Keeps the id, dimensions, max health
   * and current view.
   */
  reset({ position = { x: 0, y: 0, z: 0 }, yaw = Math.PI, pitch = 0, view = this.view }: PlayerSpawn = {}) {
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
    this.knock = null
    this.movement.reset()
    this.weaponry.reset()
  }

  /** Dead with nothing left to get back up with, and no second chance to decide of. */
  get out() {
    return !this.alive && this.winds <= 0 && !this.pending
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
    this.getUp()
    return true
  }

  /** Stand again where the player is, keeping everything carried: the next wave, a bought second chance. */
  getUp(position?: { x: number; y?: number; z: number }) {
    if (position) {
      this.position.x = position.x
      this.position.y = position.y ?? this.position.y
      this.position.z = position.z
    }

    this.alive = true
    this.pending = false
    this.hp = this.maxHp
    this.invuln = reviveImmunity(this.mods)
    this.hurtT = 0
    this.knock = null
    this.vy = 0
    this.movement.reset()
    this.weaponry.reloadT = 0
  }

  /** The player as a save keeps them; what they carry is kept apart. */
  save(): SavedPlayer {
    const { x, y, z } = this.position
    const { movement } = this

    return {
      x,
      y,
      z,
      yaw: this.yaw,
      pitch: this.pitch,
      hp: this.hp,
      maxHp: this.maxHp,
      alive: this.alive,
      pending: this.pending,
      winds: this.winds,
      shieldT: this.shieldT,
      shieldCd: this.shieldCd,
      invuln: this.invuln,
      vy: this.vy,
      held: this.weaponry.curW,
      dashCd: movement.dashCd,
    }
  }

  /** Stand again as a save left them; what they carry is given back apart. */
  restore(saved: SavedPlayer) {
    this.position.x = saved.x
    this.position.y = saved.y
    this.position.z = saved.z
    this.yaw = saved.yaw
    this.pitch = saved.pitch
    this.maxHp = saved.maxHp
    this.hp = saved.hp
    this.alive = saved.alive
    this.pending = saved.pending
    this.winds = saved.winds
    this.shieldT = saved.shieldT
    this.shieldCd = saved.shieldCd
    this.invuln = saved.invuln
    this.knock = null
    this.vy = saved.vy
    // Standing still on the ground, or falling from where they were.
    this.movement.onGround = saved.vy === 0
    this.movement.dashCd = saved.dashCd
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
   * Whether the camera is in first person. A dead player always is, and a scope
   * is looked through from the eye, whatever view was chosen.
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
    this.view = this.view === PLAYER_VIEWS.FIRST_PERSON ? PLAYER_VIEWS.THIRD_PERSON : PLAYER_VIEWS.FIRST_PERSON
    this.events.emit(PLAYER_EVENTS.VIEW_CHANGED, { player: this, view: this.view })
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

    this.events.emit(ACTOR_EVENTS.HIT, { actor: this, damage: absorbed, source })
    return absorbed
  }

  /**
   * The player ignores damage while dead, during dash invulnerability or
   * while the shield is active.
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
    this.disposed = true
  }
}
