/*
 * The first-person arms with a grenade: the owner's voxel grenade in the right
 * hand, and the clips that pull its pin and throw it. The clips are made here,
 * from the grip of the pistol, by saying where each hand goes.
 */
import * as THREE from "three"

import { PIN_SECONDS, THROW_SECONDS, RELEASE_SECONDS, type GrenadePhase } from "@/game/systems/combat/grenade-hand"
import { handOf, weaponBone } from "@/game/render/arm-weapon"
import type { ArmAnimator, ArmStep } from "@/game/render/arm-clips"
import { ASSET_IDS } from "@/game/render/asset-registry"
import { drawOnTop } from "@/game/render/held-depth"
import type { ModelInstance, ModelSource } from "@/game/render/model-factory"

/** Metres for one unit of the model, about 14 cm tall. */
const SCALE = 0.13
/** From the grip to the middle of the grenade, seen from the eye. */
const ABOVE_FIST = [0, 0.085, -0.035] as const
/** The ring and its pin, among the parts of the model. */
const PIN_PARTS = ["metal_3", "brass2_2", "brass2_3", "brass2_4", "brass2_5"]
/** When the left hand takes the ring away. */
const PULL_SECONDS = 0.28
/** The pose the grip of both hands comes from. */
const GRIP = "glock17__hold"
const EQUIP_SECONDS = 0.35

export const GRENADE_STEPS: Record<"equip" | GrenadePhase, readonly ArmStep[]> = {
  equip: [{ action: "equip", seconds: EQUIP_SECONDS }],
  held: [],
  aiming: [{ action: "pin", seconds: PIN_SECONDS }],
  thrown: [{ action: "throw", seconds: THROW_SECONDS }],
}

type Point = [number, number, number]
/** Where a hand is, seen from the eye, which way its arm points and bends. */
interface Hand {
  at: Point
  toward: Point
  bend?: number
}
type Key = [time: number, right: Hand, left: Hand]

const hand = (at: Point, toward: Point, bend = 0): Hand => ({ at, toward, bend })

const HELD = hand([0.24, -0.3, -0.84], [-0.3, 0.45, -0.85])
const LOW = hand([0.3, -0.85, -0.7], [-0.2, 0.2, -0.95])
const PULL = hand([0.12, -0.25, -0.82], [-0.45, 0.4, -0.8])
const COCKED = hand([0.46, -0.12, -0.8], [-0.1, 0.75, -0.65], 0.7)
const WIND = hand([0.52, 0, -0.7], [0, 0.9, -0.45], 1.1)
const EXTENDED = hand([0.14, -0.1, -1.3], [-0.2, 0.62, -0.76], -0.1)
const AFTER = hand([-0.04, -0.46, -1.1], [-0.4, 0.3, -0.86])

const OUT = hand([-0.5, -0.95, -0.65], [0.2, 0.3, -0.9])
/** At the ring, on top of the grenade. */
const RING = hand([0.02, -0.19, -0.82], [0.6, 0.4, -0.7])
const AWAY = hand([-0.34, -0.3, -0.78], [0.3, 0.55, -0.75])
const BALANCE = hand([-0.46, -0.5, -0.85], [0.25, 0.45, -0.86])

const CLIPS: Record<string, Key[]> = {
  hold: [[0, HELD, OUT]],
  sprint: [[0, LOW, OUT]],
  equip: [
    [0, LOW, OUT],
    [EQUIP_SECONDS, HELD, OUT],
  ],
  pin: [
    [0, HELD, OUT],
    [0.2, PULL, RING],
    [PULL_SECONDS, PULL, RING],
    [0.38, PULL, AWAY],
    [PIN_SECONDS, COCKED, BALANCE],
  ],
  aim: [[0, COCKED, BALANCE]],
  throw: [
    [0, COCKED, BALANCE],
    [0.08, WIND, BALANCE],
    [RELEASE_SECONDS, EXTENDED, OUT],
    [0.3, AFTER, OUT],
    [THROW_SECONDS, LOW, OUT],
  ],
}

interface Arm {
  shoulder: THREE.Object3D
  forearm: THREE.Object3D
  grip: THREE.Object3D
  turn: THREE.Quaternion
  elbow: THREE.Quaternion
}

const ELBOW_AXIS = new THREE.Vector3(1, 0, 0)

/** Turn and place one arm so that its hand is where `to` says. */
const pose = (arms: THREE.Object3D, arm: Arm, to: Hand) => {
  const { shoulder, forearm, grip } = arm
  forearm.quaternion.setFromAxisAngle(ELBOW_AXIS, to.bend ?? 0).premultiply(arm.elbow)
  shoulder.position.set(0, 0, 0)
  shoulder.quaternion.copy(arm.turn)
  arms.updateWorldMatrix(true, true)
  const reach = arms.worldToLocal(grip.getWorldPosition(new THREE.Vector3()))
  const swing = new THREE.Quaternion().setFromUnitVectors(reach.clone().normalize(), new THREE.Vector3(...to.toward).normalize())
  shoulder.quaternion.premultiply(swing)
  shoulder.position.set(...to.at).sub(reach.applyQuaternion(swing))
}

/**
 * The clips of the arms holding a grenade, by action, and the turn that keeps
 * the grenade upright in the hand while it is held.
 */
export const grenadeClips = (arms: THREE.Object3D, clips: ReadonlyMap<string, THREE.AnimationClip>) => {
  const grip = clips.get(GRIP)
  const made = new Map<string, THREE.AnimationClip>()
  const upright = new THREE.Quaternion()

  if (!grip) return { clips: made, upright }

  // Read the grip on the bones, then give them back as they were.
  const bones: THREE.Object3D[] = []
  arms.traverse((node) => bones.push(node))
  const before = bones.map((bone) => ({ position: bone.position.clone(), quaternion: bone.quaternion.clone() }))

  for (const track of grip.tracks) {
    const [name, property] = track.name.split(".")
    const bone = name ? arms.getObjectByName(name) : undefined

    if (!bone) continue

    if (property === "quaternion") bone.quaternion.fromArray(track.values)
    if (property === "position") bone.position.fromArray(track.values)
  }

  const side = (suffix: "right" | "left"): Arm | null => {
    const shoulder = arms.getObjectByName(`arm_${suffix}`)
    const forearm = arms.getObjectByName(`forearm_${suffix}`)
    const hold = handOf(arms, suffix)
    return shoulder && forearm && hold ? { shoulder, forearm, grip: hold, turn: shoulder.quaternion.clone(), elbow: forearm.quaternion.clone() } : null
  }
  const right = side("right")
  const left = side("left")

  if (right && left) {
    // The fingers of the grip, the same all along.
    const still = grip.tracks
      .filter(({ name }) => !/^(arm|forearm)_/.test(name))
      .map((track) => {
        const Track = track.name.endsWith(".quaternion") ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack
        const first = track.values.slice(0, track.getValueSize())
        return new Track(track.name, [0], Array.from(first))
      })

    for (const [action, keys] of Object.entries(CLIPS)) {
      const single = keys.length === 1
      const [only] = keys
      const times = single ? [0, 1] : keys.map(([time]) => time)
      const frames = single ? [only, only] : keys
      const values = new Map<string, number[]>()
      const keep = (name: string, numbers: number[]) => values.set(name, [...(values.get(name) ?? []), ...numbers])

      for (const [, ...hands] of frames) {
        for (const [index, arm] of [right, left].entries()) {
          pose(arms, arm, hands[index])
          const { shoulder, forearm } = arm
          keep(`${shoulder.name}.position`, shoulder.position.toArray())
          keep(`${shoulder.name}.quaternion`, shoulder.quaternion.toArray())
          keep(`${forearm.name}.quaternion`, forearm.quaternion.toArray())
        }
      }

      const tracks = [...values].map(([name, numbers]) =>
        name.endsWith(".position") ? new THREE.VectorKeyframeTrack(name, times, numbers) : new THREE.QuaternionKeyframeTrack(name, times, numbers),
      )
      made.set(action, new THREE.AnimationClip(`grenade__${action}`, -1, [...tracks, ...still.map((track) => track.clone())]))
    }

    pose(arms, right, HELD)
    arms.updateWorldMatrix(true, true)
    right.grip.getWorldQuaternion(upright).invert()
    upright.multiply(arms.getWorldQuaternion(new THREE.Quaternion()))
  }

  bones.forEach((bone, i) => {
    bone.position.copy(before[i].position)
    bone.quaternion.copy(before[i].quaternion)
  })
  return { clips: made, upright }
}

/** The grenade in the first-person hands: the owner's voxel grenade in the right hand, its pin taken away by the left, and the phase it is shown in. */
export class GrenadeHand {
  readonly prop = new THREE.Group()
  readonly #pin = new THREE.Group()
  #time = 0
  #model: ModelInstance | null = null
  #disposed = false
  #phase: GrenadePhase | null = null
  readonly #left: THREE.Object3D | null
  readonly #clips: ReadonlyMap<string, THREE.AnimationClip>

  /**
   * @param made The clips made for the arms from the grip of the pistol, and the turn that keeps the grenade upright.
   * @param models The models of the game: the grenade is theirs, loaded once and shared.
   * @param failed Says the grenade never came: the hand then closes on nothing.
   */
  constructor(arms: THREE.Object3D, made: ReturnType<typeof grenadeClips>, models: ModelSource, failed: (error: unknown) => void) {
    this.#clips = made.clips
    this.#left = handOf(arms, "left")
    this.prop.quaternion.copy(made.upright)
    this.prop.position.set(...ABOVE_FIST).applyQuaternion(made.upright)
    this.prop.visible = false
    this.prop.add(this.#pin)
    weaponBone(arms).add(this.prop)

    models
      .create(ASSET_IDS.GRENADE)
      .then((model) => {
        // Taken away while its model was on its way.
        if (this.#disposed) return model.dispose()

        this.#model = model
        drawOnTop(model.object)
        model.object.scale.setScalar(SCALE)
        this.#pin.scale.setScalar(SCALE)

        for (const name of PIN_PARTS) {
          const part = model.object.getObjectByName(name)
          if (part) this.#pin.add(part)
        }

        this.prop.add(model.object)
      })
      .catch(failed)
  }

  /** The phase shown, `held`, `aiming` or `thrown`; `null` with no grenade in hand. */
  get phase(): GrenadePhase | null {
    return this.#phase
  }

  /** Whether the arms have a clip of their own for `action` under the grenade; without one the hold stands for the step. */
  has(action: string) {
    return this.#clips.has(action)
  }

  /** Show the grenade in place of the weapon, or `null` to take the weapon back. The arms follow: the draw as it comes, then the steps of the phases. */
  show(phase: GrenadePhase | null, arms: ArmAnimator) {
    if (phase === this.#phase) return

    const from = this.#phase
    this.#phase = phase
    this.#time = 0
    this.prop.visible = phase !== null
    if (phase !== "thrown") this.#restorePin()

    if (!phase) arms.draw()
    else if (!from) arms.act(GRENADE_STEPS.equip)
    else arms.act(GRENADE_STEPS[phase])
  }

  update(dt: number) {
    const phase = this.#phase
    if (!phase) return

    this.#time += dt

    if (phase === "aiming" && this.#time >= PULL_SECONDS) {
      if (this.#left && this.#pin.parent === this.prop) this.#left.attach(this.#pin)
    }

    if (phase === "thrown") {
      this.prop.visible = this.#time < RELEASE_SECONDS
      if (this.#time >= RELEASE_SECONDS) this.#pin.visible = false
    }
  }

  dispose() {
    this.#disposed = true
    this.#restorePin()
    this.prop.removeFromParent()
    this.#model?.dispose()
    this.#model = null
  }

  #restorePin() {
    this.#pin.visible = true

    if (this.#pin.parent === this.prop) return

    this.prop.add(this.#pin)
    this.#pin.position.set(0, 0, 0)
    this.#pin.quaternion.identity()
    this.#pin.scale.setScalar(SCALE)
  }
}
