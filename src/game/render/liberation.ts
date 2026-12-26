/*
 * The end of the war: once the king has fallen the camera leaves the player and
 * climbs over the castle while the flags turn blue and the sky turns to dawn.
 */
import type { PerspectiveCamera } from 'three'

import { BOSS } from '../data/boss.ts'
import { HILL } from '../world/royaume/ground.ts'

/** Seconds into the sequence when the flags start to turn, and how long. */
const TURN_AT = 2
const TURN_FOR = 4
/** The death of the king is left to the player before the camera moves. */
const HOLD = 1.5

export interface Liberated {
  liberate(share: number): void
}

export class Liberation {
  #time = 0
  #seen = false

  /** Whether the camera is the sequence's. */
  get filming() {
    return this.#time > HOLD
  }

  /**
   * `king` is whether he is still standing, `null` when that cannot be told.
   */
  update(
    dt: number,
    king: boolean | null,
    camera: PerspectiveCamera,
    painted: readonly (Liberated | null)[],
  ) {
    if (king) this.#seen = true
    if (!this.#seen || king) return
    this.#time += dt
    const share = Math.min(1, Math.max(0, (this.#time - TURN_AT) / TURN_FOR))
    for (const view of painted) view?.liberate(share)
    if (!this.filming) return
    const t = this.#time - HOLD
    const angle = t * 0.16
    const reach = 45 + t * 6
    const { x, z } = BOSS.throne
    camera.position.set(
      x + Math.sin(angle) * reach,
      HILL.h + 14 + t * 2.5,
      z + Math.cos(angle) * reach,
    )
    camera.lookAt(x, HILL.h + 10, z)
  }
}
