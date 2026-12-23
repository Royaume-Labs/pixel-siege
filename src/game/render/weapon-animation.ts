import * as THREE from 'three'
import { PLAYER_POSTURES } from '../core/constants.ts'

/**
 * Character-rig weapon animation states. Every rigged weapon asset ships one
 * clip per state in first person (`fp_<state>`) and third person
 * (`tp_<state>`), as required by `docs/weapons-catalogue.md`.
 */
export const WEAPON_ANIMATION_STATES = Object.freeze({
  IDLE: 'idle',
  RUN: 'run',
  SPRINT: 'sprint',
  CROUCH: 'crouch',
  ADS: 'ads',
  FIRE: 'fire',
  RELOAD: 'reload',
  INSPECT: 'inspect',
  EQUIP: 'equip',
  UNEQUIP: 'unequip',
  JUMP: 'jump',
  FALL: 'fall',
})

/**
 * States that loop while active. Every other state is a one-shot action that
 * returns to the resolved base state when its clip finishes.
 */
export const WEAPON_ANIMATION_LOOP_STATES = Object.freeze(
  new Set(['idle', 'run', 'sprint', 'crouch', 'ads']),
)

/**
 * One-shot actions triggered by gameplay on top of the base state.
 */
export const WEAPON_ANIMATION_ACTIONS = Object.freeze(
  new Set(['fire', 'reload', 'inspect', 'equip', 'unequip']),
)

/** Clip name prefix per perspective. */
export const WEAPON_CLIP_PREFIX = Object.freeze({
  FIRST_PERSON: 'fp',
  THIRD_PERSON: 'tp',
})

const STATE_VALUES = new Set(Object.values(WEAPON_ANIMATION_STATES))

function assertState(state: string) {
  if (!STATE_VALUES.has(state)) {
    throw new RangeError(`Unknown weapon animation state: "${state}"`)
  }
}

/**
 * Clip name of a weapon state in one perspective: `fp_idle`, `tp_reload`, ...
 *
 * @param {string} state One of `WEAPON_ANIMATION_STATES`.
 * @param {{ firstPerson: boolean }} perspective
 * @returns {string}
 */
export function weaponClipName(state: string, { firstPerson }: { firstPerson: boolean }): string {
  assertState(state)
  const prefix = firstPerson
    ? WEAPON_CLIP_PREFIX.FIRST_PERSON
    : WEAPON_CLIP_PREFIX.THIRD_PERSON
  return `${prefix}_${state}`
}

/**
 * Whether a weapon state loops while active.
 *
 * @param {string} state
 * @returns {boolean}
 */
export function isWeaponLoopState(state: string): boolean {
  assertState(state)
  return WEAPON_ANIMATION_LOOP_STATES.has(state)
}

/**
 * Resolve the weapon animation state from the player state and the weapon
 * runtime flags (`action`, `aiming`, `sprinting`).
 *
 * Priority: a running one-shot action wins; then aim down sights, the
 * airborne states (`jump` while rising, `fall` while descending), the crouch
 * posture, locomotion (`sprint` or `run`) and finally `idle`.
 *
 * @param {import('../entities/player/player.ts').Player} player
 * @param {object} [weaponState]
 * @param {string|null} [weaponState.action] One of `WEAPON_ANIMATION_ACTIONS`.
 * @param {boolean} [weaponState.aiming]
 * @param {boolean} [weaponState.sprinting]
 * @returns {string}
 */
export function resolveWeaponAnimationState(
  player: import('../entities/player/player.ts').Player,
  { action = null, aiming = false, sprinting = false }: { action?: string | null; aiming?: boolean; sprinting?: boolean } = {},
): string {
  if (!player) {
    throw new TypeError('resolveWeaponAnimationState requires a player')
  }
  if (action !== null && action !== undefined) {
    if (!WEAPON_ANIMATION_ACTIONS.has(action)) {
      throw new RangeError(`Unknown weapon animation action: "${action}"`)
    }
    return action
  }
  if (aiming) return WEAPON_ANIMATION_STATES.ADS
  if (!player.grounded) {
    return player.vy > 0
      ? WEAPON_ANIMATION_STATES.JUMP
      : WEAPON_ANIMATION_STATES.FALL
  }
  if (player.posture === PLAYER_POSTURES.CROUCHED) {
    return WEAPON_ANIMATION_STATES.CROUCH
  }
  if (player.moving) {
    return sprinting
      ? WEAPON_ANIMATION_STATES.SPRINT
      : WEAPON_ANIMATION_STATES.RUN
  }
  return WEAPON_ANIMATION_STATES.IDLE
}

const CROSS_FADE_SECONDS = 0.12

/**
 * Plays the `fp_*` or `tp_*` clips of one instantiated rigged weapon on its
 * own `THREE.AnimationMixer`.
 *
 * The player drives a base state every frame (`play`) and may trigger a
 * one-shot action (`playAction`); the action plays to the end and the player
 * then returns to the current base state.
 */
export class WeaponAnimationPlayer {
  declare actions: any
  declare disposed: any
  declare actionState: any
  declare currentAction: any
  declare currentClipName: any
  declare clips: any
  declare baseState: string
  declare handleFinished: any
  declare root: Object3D<Object3DEventMap> | AnimationObjectGroup
  declare mixer: THREE.AnimationMixer<THREE.AnimationMixerEventMap>
  declare firstPerson: boolean
  declare instance: { object: THREE.Object3D; animations?: object[] }
  /**
   * @param {object} options
   * @param {{ object: THREE.Object3D, animations?: object[] }} options.instance
   * @param {boolean} options.firstPerson
   */
  constructor({ instance, firstPerson }: { instance: { object: THREE.Object3D; animations?: object[] }; firstPerson: boolean }) {
    if (!instance || !instance.object?.isObject3D) {
      throw new TypeError('WeaponAnimationPlayer requires a model instance')
    }
    this.instance = instance
    this.firstPerson = Boolean(firstPerson)
    this.root = instance.object
    this.mixer = new THREE.AnimationMixer(this.root)
    this.clips = new Map(
      (instance.animations ?? []).map((clip) => [clip.name, clip]),
    )
    this.actions = new Map()
    this.baseState = null
    this.actionState = null
    this.currentClipName = null
    this.currentAction = null
    this.disposed = false
    this.handleFinished = (event: { action: any }) => {
      if (this.actionState && event.action === this.currentAction) {
        this.actionState = null
        this.#applyState()
      }
    }
    this.mixer.addEventListener('finished', this.handleFinished)
  }

  /**
   * Set the base state resolved from the player state.
   *
   * @param {string} state One of `WEAPON_ANIMATION_STATES`.
   */
  play(state: string) {
    this.#assertNotDisposed()
    assertState(state)
    this.baseState = state
    if (!this.actionState) this.#applyState()
  }

  /**
   * Trigger a one-shot action on top of the base state.
   *
   * @param {string} action One of `WEAPON_ANIMATION_ACTIONS`.
   */
  playAction(action: string) {
    this.#assertNotDisposed()
    if (!WEAPON_ANIMATION_ACTIONS.has(action)) {
      throw new RangeError(`Unknown weapon animation action: "${action}"`)
    }
    this.actionState = action
    this.#applyState()
  }

  /**
   * Whether a clip is currently playing.
   *
   * @param {string} name Clip name, for example `fp_idle`.
   * @returns {boolean}
   */
  isPlayingClip(name: string): boolean {
    return this.currentClipName === name
  }

  #applyState() {
    const state = this.actionState ?? this.baseState
    if (!state) return
    const name = weaponClipName(state, { firstPerson: this.firstPerson })
    this.#startClip(name, isWeaponLoopState(state))
  }

  #startClip(name: any, loop: any) {
    if (this.currentClipName === name) return
    const clip = this.clips.get(name)
    if (!clip) {
      throw new Error(`Unknown weapon clip: "${name}"`)
    }
    const previous = this.currentAction
    let action = this.actions.get(name)
    if (!action) {
      action = this.mixer.clipAction(clip)
      this.actions.set(name, action)
    }
    action.reset()
    action.setLoop(
      loop ? THREE.LoopRepeat : THREE.LoopOnce,
      loop ? Infinity : 1,
    )
    action.clampWhenFinished = !loop
    action.enabled = true
    action.setEffectiveTimeScale(1)
    action.setEffectiveWeight(1)
    action.play()
    if (previous && previous !== action) {
      action.crossFadeFrom(previous, CROSS_FADE_SECONDS, false)
    }
    this.currentAction = action
    this.currentClipName = name
  }

  /**
   * Advance the active clip.
   *
   * @param {number} dt Frame delta in seconds.
   */
  update(dt: number) {
    if (this.disposed) return
    this.mixer.update(dt)
  }

  /**
   * Stop the clips and release the mixer. The model instance itself is owned
   * by the caller and stays untouched.
   */
  dispose() {
    if (this.disposed) return
    this.mixer.removeEventListener('finished', this.handleFinished)
    this.mixer.stopAllAction()
    this.actions.clear()
    this.currentAction = null
    this.currentClipName = null
    this.disposed = true
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed weapon animation player')
    }
  }
}
