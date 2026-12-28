/*
 * Plays the clips of one zombie from what the game records: its pace, the
 * blow it throws, its wounds and its death. Read-only over the enemy.
 */
import * as THREE from "three"

import type { ZombieSpec } from "@/game/data/zombies/index"

/** What has been shot off, as the game records it. */
export interface WoundSource {
  head: boolean
  armLeft: boolean
  armRight: boolean
  legs: boolean
}

export interface ZombieSource {
  id: number
  hp: number
  spawnT: number
  spawnDuration: number
  attackSeq?: number
  attackName?: string
  wounds?: WoundSource | null
}

const FADE = 0.15
/** Bounds on how far a clip is sped up or slowed down. */
const PACE = { min: 0.6, max: 1.9 }
/** Seconds a body stays once its death clip is over. */
const LINGER = 0.5

export class ZombieAnimator {
  readonly mixer: THREE.AnimationMixer
  #actions: Map<string, THREE.AnimationAction>
  #model: THREE.Object3D
  #spec: ZombieSpec
  #scale: number
  #id: number
  #loop: THREE.AnimationAction | null = null
  #once: THREE.AnimationAction | null = null
  #attackSeq: number
  #spawnT: number
  #headless = false
  #legless = false
  /** Seconds the mixer was not given since it last followed: it gets them then, so the clips keep their speed. */
  #owed = 0
  /** A clip started since the mixer last followed: that frame follows, whatever the cadence. */
  #started = false
  /** Seconds the body stays after its death. */
  corpseTime = 0

  constructor(model: THREE.Object3D, clips: readonly THREE.AnimationClip[], spec: ZombieSpec, source: ZombieSource) {
    this.#model = model
    this.#spec = spec
    this.#id = source.id
    this.#attackSeq = source.attackSeq ?? 0
    this.#spawnT = source.spawnT
    this.#scale = spec.height / spec.modelHeight
    model.scale.setScalar(this.#scale)
    this.mixer = new THREE.AnimationMixer(model)
    this.#actions = new Map(clips.map((clip) => [clip.name, this.mixer.clipAction(clip)]))
    if (source.spawnT > 0) this.#emerge(source)
  }

  /**
   * `speed` in metres per second, `dt` in seconds. The game is read every
   * frame; the mixer follows when `follow` says so, by the time skipped since.
   */
  update(dt: number, source: ZombieSource, speed: number, follow = true) {
    this.#wound(source.wounds)

    if ((source.attackSeq ?? 0) > this.#attackSeq) {
      this.#play(source.attackName!)
    }
    // A shot does not make a zombie step back: it keeps coming. The flash and
    // the squash of the hit are drawn by the view, the walk is not interrupted.

    this.#attackSeq = source.attackSeq ?? 0
    // Time under the ground again: the zombie was brought back, and digs out as it first did.
    if (source.spawnT > this.#spawnT) this.#emerge(source)
    this.#spawnT = source.spawnT
    if (source.spawnT <= 0 && !this.#once?.isRunning()) this.#move(speed)
    this.#advance(dt, follow)
  }

  /** A corpse only plays its death: at the cadence of the living. */
  tick(dt: number, follow = true) {
    this.#advance(dt, follow)
  }

  die(wounds?: WoundSource | null) {
    this.#wound(wounds)
    const { death, headshot } = this.#spec.clips
    const action = this.#actions.get(this.#headless ? headshot : death[this.#id % death.length]!)

    if (!action) return

    // The clips stopped put the model back on its rest pose: the death is shown in its place this frame.
    this.#start()
    this.mixer.stopAllAction()
    action.reset().setLoop(THREE.LoopOnce, 1)
    action.clampWhenFinished = true
    action.play()
    this.corpseTime = action.getClip().duration + LINGER
  }

  #emerge({ spawnT, spawnDuration }: ZombieSource) {
    const action = this.#play(this.#spec.clips.emerge ?? "emerge_from_ground")

    if (!action) return

    const { duration } = action.getClip()
    action.timeScale = duration / spawnDuration
    action.time = duration * (1 - spawnT / spawnDuration)
  }

  #play(name: string) {
    const action = this.#actions.get(name)

    if (!action) return null

    this.#start()
    this.#once?.fadeOut(FADE)
    this.#loop?.fadeOut(FADE)
    this.#loop = null
    action.reset().setLoop(THREE.LoopOnce, 1).fadeIn(FADE).play()
    action.timeScale = 1
    this.#once = action
    return action
  }

  #move(speed: number) {
    const { move, idle, crawl, dormant } = this.#spec.clips
    const walking = speed > 0.3
    const pace = move[this.#id % move.length]!
    const name = dormant && !this.#attackSeq ? dormant : this.#legless && crawl ? crawl : walking ? pace.clip : idle[this.#id % idle.length]!
    const next = this.#actions.get(name)

    if (!next) return

    next.timeScale = walking && !this.#legless ? THREE.MathUtils.clamp(speed / (pace.speed * this.#scale), PACE.min, PACE.max) : 1

    if (next === this.#loop) return

    this.#start()
    this.#once?.fadeOut(FADE)
    this.#once = null
    this.#loop?.fadeOut(FADE)
    next.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(FADE).play()
    this.#loop = next
  }

  /** A clip that starts is shown from its first frame: it takes none of the time skipped before it, and that frame follows. */
  #start() {
    this.#owed = 0
    this.#started = true
  }

  /** Moves the clips by the time skipped since they last followed, when they follow. */
  #advance(dt: number, follow: boolean) {
    this.#owed += dt

    if (!follow && !this.#started) return

    this.mixer.update(this.#owed)
    this.#owed = 0
    this.#started = false
  }

  /** Hides what has been shot off. */
  #wound(wounds?: WoundSource | null) {
    if (!wounds) return

    this.#headless = wounds.head
    this.#legless = wounds.legs
    this.#hide("head", wounds.head)
    this.#hide("arm_right", wounds.armRight)
    this.#hide("arm_left", wounds.armLeft)
  }

  #hide(name: string, lost: boolean) {
    if (!lost) return

    const node = this.#model.getObjectByName(name)
    if (node) node.visible = false
  }
}
