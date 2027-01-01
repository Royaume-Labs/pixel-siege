/*
 * The end of the war: once the king has fallen the camera leaves the player
 * and backs away from his seat down the hall it opens to, at the height of
 * the hall; past the end of the hall it climbs, and the freed castle shows
 * under a sky that turns to dawn while the flags turn blue.
 */
import type { PerspectiveCamera } from "three"

import type { MapBoss } from "@/game/world/map-definition"

/** Seconds into the sequence when the flags start to turn, and how long. */
const TURN_AT = 2
const TURN_FOR = 4
/** The death of the king is left to the player before the camera moves. */
const HOLD = 1.5
/** Metres in front of the seat the camera starts, how fast it backs away, and how much it speeds up. */
const NEAR = 13
const AWAY = 13
const FASTER = 1.7
/** Height of the camera over the seat at the start, how much it sinks by the end of the hall, and the metres it climbs per metre past it. */
const OVER_SEAT = 3
const SINK = 3
const CLIMB = 0.3

export interface Liberated {
  liberate(share: number): void
}

/** What the camera leaves and looks back at: the seat of the king, and the hall it opens to. */
export interface Focus {
  x: number
  y: number
  z: number
  /** How far the hall opens in front of the seat, and the unit way it opens to, on the ground. */
  hall: {
    length: number
    x: number
    z: number
  }
}

/** The centre the camera backs away from, filled into `out` so that a run reuses one. */
export const focusAt = (boss: MapBoss, ground: number, out: Focus): Focus => {
  const { throne, rise, hall } = boss
  const reach = Math.hypot(hall.to.x, hall.to.z) || 1
  out.x = throne.x
  out.y = ground + rise
  out.z = throne.z
  out.hall.length = hall.length
  out.hall.x = hall.to.x / reach
  out.hall.z = hall.to.z / reach

  return out
}

export class Liberation {
  #time = 0
  #seen = false
  readonly #focus: Focus

  /** `focus` is read as it stands when the camera moves: the throne of the map, as the run holds it. */
  constructor(focus: Focus) {
    this.#focus = focus
  }

  /** Whether the camera is the sequence's. */
  get filming() {
    return this.#time > HOLD
  }

  update(dt: number, king: boolean | null, camera: PerspectiveCamera, painted: readonly (Liberated | null)[]) {
    if (king) this.#seen = true
    if (!this.#seen || king) return

    this.#time += dt
    const share = Math.min(1, Math.max(0, (this.#time - TURN_AT) / TURN_FOR))

    for (const view of painted) view?.liberate(share)

    if (!this.filming) return

    const t = this.#time - HOLD
    const { x, y, z, hall } = this.#focus
    const back = NEAR + AWAY * t + FASTER * t * t
    const past = Math.max(0, back - hall.length)
    const along = Math.min(1, back / hall.length)
    // Down the middle of the hall, sinking towards its door; climbing only once past it.
    camera.position.set(x + hall.x * back, y + OVER_SEAT - SINK * along + past * CLIMB, z + hall.z * back)
    camera.lookAt(x, y, z)
  }
}
