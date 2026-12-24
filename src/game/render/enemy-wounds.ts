/*
 * Shows the wounds of one monster: what comes off, the twist of a torn arm,
 * the crawl without legs and the last strides without a head.
 */
import * as THREE from 'three'

import { Dismemberable } from './dismember.ts'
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
const TWIST = 0.85
const TWIST_DECAY = 4.5
const LIE = -1.2
const BONES = {
  head: ['head', 'jaw'],
  armRight: ['arm_upper_right', 'arm_lower_right', 'hand_right'],
  armLeft: ['arm_upper_left', 'arm_lower_left', 'hand_left'],
  legs: [
    'leg_upper_right',
    'leg_lower_right',
    'foot_right',
    'leg_upper_left',
    'leg_lower_left',
    'foot_left',
  ],
} as const
const LIMBS = ['head', 'armRight', 'armLeft', 'legs'] as const

export class EnemyWounds {
  /** Yaw added by the shock of a torn arm, in radians. */
  twist = 0
  crawling = false
  headless = false
  #body: Dismemberable
  #done = new Set<string>()
  #holes = 0
  #crawl = 0
  #gore: GoreEffects

  #machine: boolean

  constructor(model: THREE.Object3D, gore: GoreEffects, machine = false) {
    this.#gore = gore
    this.#machine = machine
    this.#body = new Dismemberable(model, gore.material, gore.inside, gore.box)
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
      const cut = this.#body.sever(BONES[limb])
      if (!cut) continue
      if (limb === 'head') {
        // A head bursts: no piece, only bits and blood.
        this.headless = true
        for (const piece of cut.pieces) piece.geometry.dispose()
        this.#spray(cut.centre, push, floor, 160, cut.colours)
        continue
      }
      if (limb === 'legs') this.crawling = true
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
}
