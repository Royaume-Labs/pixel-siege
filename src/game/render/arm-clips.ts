/*
 * What the arms are doing, and the clips that show it. The first-person arms,
 * the soldier and the weapon each hold their own clips: they follow one
 * `ArmAnimator`, so they play the same action at the same time.
 */
import * as THREE from 'three'

export type ArmStance = 'hold' | 'sprint' | 'aim'

/** One clip of an action, spread over the time the game gives it. */
export interface ArmStep {
  action: string
  /** Seconds the step lasts. */
  seconds: number
  /** Seconds one pass of the clip takes; `seconds` when it plays once. */
  cycle?: number
}

/** The clip to show: `serial` changes each time it starts over. */
export interface ArmPose {
  action: string
  cycle: number | null
  loop: boolean
  serial: number
}

const FADE_SECONDS = 0.12
/** Passes of the shell clip, and how long each part of the reload weighs. */
const SHELL = { start: 0.45, each: 0.62, end: 0.75 }

/** Seconds of each one-shot action; a reload gets its own from the game. */
const SECONDS = {
  equip: 0.7,
  fire: 0.12,
  aim_fire: 0.12,
  attack: 0.45,
  attack_heavy: 0.6,
}
/** A pump gun works its action in the fire clip. */
const PUMP_FIRE_SECONDS = 0.6

/** The steps of a reload lasting `seconds`, `rounds` shells at a time or not. */
export function reloadSteps(seconds: number, rounds: number | null): ArmStep[] {
  if (rounds === null) return [{ action: 'reload', seconds }]
  const shells = Math.max(1, rounds)
  const scale = seconds / (SHELL.start + SHELL.each * shells + SHELL.end)
  return [
    { action: 'reload_start', seconds: SHELL.start * scale },
    {
      action: 'reload_shell',
      seconds: SHELL.each * shells * scale,
      cycle: SHELL.each * scale,
    },
    { action: 'reload_end', seconds: SHELL.end * scale },
  ]
}

export class ArmAnimator {
  stance: ArmStance = 'hold'
  #steps: ArmStep[] = []
  #left = 0
  #serial = 0
  #shownStance: ArmStance = 'hold'

  /** Play `steps` in turn, then go back to the stance. */
  act(steps: readonly ArmStep[]) {
    this.#steps = [...steps]
    this.#left = this.#steps[0]?.seconds ?? 0
    this.#serial++
  }

  stop() {
    this.act([])
  }

  #once(action: keyof typeof SECONDS, seconds = SECONDS[action]) {
    this.act([{ action, seconds }])
  }

  draw() {
    this.#once('equip')
  }

  shoot(pump = false) {
    const action = this.stance === 'aim' ? 'aim_fire' : 'fire'
    this.#once(action, pump ? PUMP_FIRE_SECONDS : undefined)
  }

  /** One hit of a melee attack. */
  swing(attack: 'stab' | 'slash') {
    this.#once(attack === 'slash' ? 'attack_heavy' : 'attack')
  }

  get action(): string {
    return this.#steps[0]?.action ?? this.stance
  }

  update(dt: number): ArmPose {
    this.#left -= dt
    while (this.#steps.length && this.#left <= 0) {
      this.#steps.shift()
      this.#left += this.#steps[0]?.seconds ?? 0
      this.#serial++
    }
    const step = this.#steps[0]
    if (!step) {
      if (this.stance !== this.#shownStance) this.#serial++
      this.#shownStance = this.stance
      return {
        action: this.stance,
        cycle: null,
        loop: true,
        serial: this.#serial,
      }
    }
    return {
      action: step.action,
      cycle: step.cycle ?? step.seconds,
      loop: step.cycle !== undefined,
      serial: this.#serial,
    }
  }
}

/** Plays on one mixer the clip of each pose, faded from the last one. */
export class ArmLayer {
  #current: THREE.AnimationAction | null = null
  #shown = ''

  readonly mixer: THREE.AnimationMixer
  readonly clips: ReadonlyMap<string, THREE.AnimationClip>

  constructor(
    mixer: THREE.AnimationMixer,
    clips: ReadonlyMap<string, THREE.AnimationClip>,
  ) {
    this.mixer = mixer
    this.clips = clips
  }

  /** Name of the clip on show, `null` when this pose has none. */
  get clip(): string | null {
    return this.#current?.getClip().name ?? null
  }

  show(name: string | null, pose?: ArmPose) {
    const key = name === null ? '' : `${name}#${pose!.serial}`
    if (key === this.#shown) return
    this.#shown = key
    const clip = name === null ? undefined : this.clips.get(name)
    const previous = this.#current
    if (!clip) {
      previous?.fadeOut(FADE_SECONDS)
      this.#current = null
      return
    }
    const action = this.mixer.clipAction(clip)
    action.reset()
    action.setLoop(
      pose!.loop ? THREE.LoopRepeat : THREE.LoopOnce,
      pose!.loop ? Infinity : 1,
    )
    action.clampWhenFinished = !pose!.loop
    action.setEffectiveTimeScale(pose!.cycle ? clip.duration / pose!.cycle : 1)
    action.setEffectiveWeight(1)
    action.play()
    if (previous && previous !== action) {
      action.crossFadeFrom(previous, FADE_SECONDS, false)
    }
    this.#current = action
  }
}

export const clipsByName = (clips: readonly THREE.AnimationClip[] = []) =>
  new Map(clips.map((clip) => [clip.name, clip]))
