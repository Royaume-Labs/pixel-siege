/*
 * The map of Operation Royaume: one fixed town, the same for everybody, built
 * in the browser from its plan.
 */
import { SPAWN_AT } from '@/game/data/kingdom-map'
import { Collider } from '@/game/world/collision/collider'
import type { Point } from '@/game/world/world-constants'
import type { WorldGeneration, WorldGeneratorLike } from '@/game/world/world'
import { propBoxes, reliefBoxes } from '@/game/world/royaume/colliders'
import { planKingdom } from '@/game/world/royaume/plan'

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
    const colliders = [...propBoxes(this.#plan.props), ...reliefBoxes()].map((box) => new Collider(box))
    return {
      seedStr: String(seed || 'ROYAUME'),
      colliders,
      spawn: SPAWN,
      kingdom: this.#plan,
    }
  }
}
