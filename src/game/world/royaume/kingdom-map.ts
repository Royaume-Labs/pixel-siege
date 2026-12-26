/*
 * The map of Operation Royaume: one fixed town, the same for everybody, built
 * in the browser from its plan.
 */
import { THEMES, type ThemeDefinition } from '../../data/themes.ts'
import { SPAWN_AT } from '../../data/kingdom-map.ts'
import { hashSeed } from '../../core/rng.ts'
import { Collider } from '../collision/collider.ts'
import type { Point } from '../scenario/types.ts'
import type { WorldGeneration, WorldGeneratorLike } from '../world.ts'
import { propBoxes, reliefBoxes } from './colliders.ts'
import { planKingdom } from './plan.ts'

const THEME: ThemeDefinition = Object.freeze({
  ...THEMES[0]!,
  id: 'kingdom',
  name: 'ROYAUME',
  sky: 0x4c1e2e,
  fog: 0x381a28,
  fogD: 0.0065,
})

/** South of the lion, where a run starts. */
const SPAWN: Point = Object.freeze({ ...SPAWN_AT })

export class KingdomMap implements WorldGeneratorLike {
  #plan: ReturnType<typeof planKingdom> | null = null

  /** Builds the plan ahead of the first run. */
  async load(_seed?: string): Promise<void> {
    this.#plan ??= planKingdom()
  }

  generate(seed: unknown): WorldGeneration {
    this.#plan ??= planKingdom()
    const colliders = [...propBoxes(this.#plan.props), ...reliefBoxes()].map(
      (box) => new Collider(box),
    )
    const seedStr = String(seed || 'ROYAUME')
    return {
      seedStr,
      seed: hashSeed(seedStr),
      theme: THEME,
      structures: [],
      colliders,
      spawn: SPAWN,
      kingdom: this.#plan,
    }
  }
}
