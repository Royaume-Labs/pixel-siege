/*
 * Shows the wounds of one monster: what comes off, the twist of a torn arm,
 * the crawl without legs and the last strides without a head.
 */
import * as THREE from 'three'

import { Dismemberable } from './dismember.ts'
import { anatomyOf, MACHINE_KINDS, type Posture } from '../data/wounds.ts'
import type { GoreEffects } from './gore-effects.ts'

/** Wounds as the game records them. */
export interface WoundSource {
  head: boolean
  armLeft: boolean
  armRight: boolean
  legs: boolean
  holes: readonly { x: number; y: number; front: boolean }[]
}

/** Seconds a headless body keeps running, then takes to fall. */
export const HEADLESS_RUN = 0.75
export const HEADLESS_FALL = 0.4

const HOLE_RADIUS = 0.17
const SPARKS = [new THREE.Color(0xffd84a), new THREE.Color(0xfff6c0)]
const LOW_DROP = 0.3
const TWIST = 0.85
const TWIST_DECAY = 4.5
const LIE = -1.2
/** Bones of each limb, by the names the models use. */
const PARTS = {
  head: /^(head|jaw)$/,
  armRight: /^((arm_upper|arm_lower|hand)_right|wing_right|bit_claw_right)/,
  armLeft: /^((arm_upper|arm_lower|hand)_left|wing_left|bit_claw_left)/,
  legs: /^(leg|foot|spider)_/,
} as const
const LIMBS = ['head', 'armRight', 'armLeft', 'legs'] as const
/** Numbered bits, rotors and segments of the bodies that shed. */
const PIECE = /^(bit|spin|seg)_(\d+|saw)$/
/** Health lost at which the last piece but one is gone. */
const SHED_UNTIL = 0.9

export class EnemyWounds {
  /** Yaw added by the shock of a torn arm, in radians. */
  twist = 0
  crawling = false
  headless = false
  readonly posture: Posture
  #body: Dismemberable
  #done = new Set<string>()
  #holes = 0
  #crawl = 0
  #gore: GoreEffects

  #machine: boolean
  #bones: string[] = []
  /** Bones of each sheddable piece, the first to fall last. */
  #pieces: string[][]
  #shed = 0

  constructor(model: THREE.Object3D, gore: GoreEffects, kind = '') {
    this.#gore = gore
    this.#machine = MACHINE_KINDS.has(kind)
    this.posture = anatomyOf(kind)?.posture ?? 'flying'
    this.#body = new Dismemberable(model, gore.material, gore.inside, gore.box)
    model.traverse((node) => {
      if ((node as THREE.Bone).isBone) this.#bones.push(node.name)
    })
    // Only the bodies with no part to aim at come apart with their health.
    this.#pieces = anatomyOf(kind) ? [] : this.#numbered()
  }

  /** Drops pieces as health runs out: `lost` is the share already gone. */
  shed(lost: number, forward: THREE.Vector3, floor: number) {
    const count = this.#pieces.length
    // One of them stays on, unless there is only one.
    const total = count > 1 ? count - 1 : count
    const due = Math.min(total, Math.floor((lost / SHED_UNTIL) * total))
    const push = forward.clone().multiplyScalar(-2)
    while (this.#shed < due) {
      const cut = this.#body.sever(this.#pieces[count - 1 - this.#shed++])
      if (!cut) continue
      this.#gore.throw(cut, push, floor)
      if (this.#machine) this.#spray(cut.centre, push, floor, 30, cut.colours)
    }
  }

  /**
   * Tears off what the game has recorded since the last frame.
   *
   * @param forward Direction the monster faces, in world space.
   */
  apply(wounds: WoundSource, forward: THREE.Vector3, floor: number) {
    // Shots come from where the monster is heading.
    const push = forward.clone().multiplyScalar(-2.5)
    for (const limb of LIMBS) {
      if (!wounds[limb] || this.#done.has(limb)) continue
      this.#done.add(limb)
      const cut = this.#body.sever(
        this.#bones.filter((bone) => PARTS[limb].test(bone)),
      )
      if (!cut) continue
      if (limb === 'head') {
        // A head bursts: no piece, only bits and blood.
        this.headless = true
        for (const piece of cut.pieces) piece.geometry.dispose()
        this.#spray(cut.centre, push, floor, 160, cut.colours)
        continue
      }
      if (limb === 'legs') this.crawling = this.posture !== 'flying'
      else this.twist = limb === 'armRight' ? -TWIST : TWIST
      this.#gore.throw(cut, push, floor)
    }
    while (this.#holes < wounds.holes.length) {
      const hole = wounds.holes[this.#holes++]
      const cut = this.#body.pierce(hole.x, hole.y, hole.front, HOLE_RADIUS)
      if (cut) this.#spray(cut.centre, push, floor, 45, cut.colours)
    }
  }

  #spray(
    from: THREE.Vector3,
    push: THREE.Vector3,
    floor: number,
    count: number,
    colours: readonly THREE.Color[],
  ) {
    const bits = this.#machine ? [...colours, ...SPARKS] : colours
    this.#gore.spray(from, push, floor, count, bits, !this.#machine)
  }

  /** Lays the body down and drags it with its arms. */
  pose(
    body: THREE.Object3D,
    arm: (side: 'right' | 'left', raise: number) => void,
    lift: () => void,
    height: number,
    dt: number,
  ) {
    this.twist *= Math.exp(-TWIST_DECAY * dt)
    body.rotation.y = this.twist
    if (!this.crawling) return
    this.#crawl += dt
    const fall = Math.min(1, this.#crawl / 0.35)
    if (this.posture === 'low') {
      // Already level: it only drops on its belly.
      body.position.set(0, -height * LOW_DROP * fall, 0)
      return
    }
    body.rotation.x = LIE * fall
    // The hips, half way up, end just above the ground and behind the middle.
    body.position.set(0, -height * 0.02 * fall, height * 0.42 * fall)
    const stroke = Math.sin(this.#crawl * 6)
    arm('right', 150 + stroke * 35)
    arm('left', 150 - stroke * 35)
    lift()
  }

  dispose() {
    this.#body.dispose()
  }

  #numbered() {
    const found = new Map<number, string[]>()
    for (const bone of this.#bones) {
      const [, group, at] = PIECE.exec(bone) ?? []
      if (!group) continue
      // Its own wings, and the legs that hang from a segment.
      const attached = new RegExp(
        group === 'seg' ? `^leg_${Number(at) + 1}_` : `^wing_${at}_`,
      )
      found.set(Number(at) || 0, [
        bone,
        ...this.#bones.filter((other) => attached.test(other)),
      ])
    }
    return [...found].sort(([a], [b]) => a - b).map(([, bones]) => bones)
  }
}
