/*
 * The map of Operation Royaume: one fixed town, the same for everybody, built
 * in the browser from its plan.
 */
import { SPAWN_AT } from '../../data/kingdom-map.ts'
import { Collider } from '../collision/collider.ts'
import type { Point } from '../world-constants.ts'
import type { WorldGeneration, WorldGeneratorLike } from '../world.ts'
import { propBoxes, reliefBoxes } from './colliders.ts'
import { planKingdom } from './plan.ts'

/** South of the lion, where a run starts. */
const SPAWN: Point = Object.freeze({ ...SPAWN_AT })

export class KingdomMap implements WorldGeneratorLike {
  #plan: ReturnType<typeof planKingdom> | null = null

  /** Builds the plan ahead of the first run. */
  load() {
    this.#plan ??= planKingdom()
  }

  generate(seed: unknown): WorldGeneration {
    this.#plan ??= planKingdom()
    const colliders = [...propBoxes(this.#plan.props), ...reliefBoxes()].map(
      (box) => new Collider(box),
    )
    return {
      seedStr: String(seed || 'ROYAUME'),
      colliders,
      spawn: SPAWN,
      kingdom: this.#plan,
    }
  }
}
