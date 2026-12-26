/*
 * The map of Operation Royaume: one fixed town, the same for everybody, built
 * in the browser from its plan.
 */
import { THEMES, type ThemeDefinition } from '../../data/themes.ts'
import { BOSS } from '../../data/boss.ts'
import { hashSeed } from '../../core/rng.ts'
import { Collider } from '../collision/collider.ts'
import type { Point } from '../scenario/types.ts'
import type { WorldGeneration, WorldGeneratorLike } from '../world.ts'
import { propBoxes, solidBoxes } from './colliders.ts'
import { CASTLE, PLAY } from './ground.ts'
import { planKingdom } from './plan.ts'

const THEME: ThemeDefinition = Object.freeze({
  ...THEMES[0]!,
  id: 'kingdom',
  name: 'ROYAUME',
  sky: 0x4c1e2e,
  fog: 0x381a28,
  fogD: 0.0065,
})

/** The avenue south of the lion, where a run starts. */
const SPAWN: Point = { x: 0, z: 62 }
/** A gate in the wall is still the end of the map. */
const BORDER_HEIGHT = 30

function border(minx: number, maxx: number, minz: number, maxz: number) {
  return new Collider({
    kind: 'border',
    minx,
    maxx,
    minz,
    maxz,
    miny: 0,
    maxy: BORDER_HEIGHT,
    map: false,
  })
}

const gates = () => [
  border(-12, 12, -PLAY - 4, -PLAY + 2),
  border(-12, 12, PLAY - 2, PLAY + 4),
  border(-PLAY - 4, -PLAY + 2, -5, 17),
  border(PLAY - 2, PLAY + 4, -5, 17),
]

/** Half width of the grand staircase of the castle, walls included. */
const STAIRS = 11

/** The hill under the castle: only its staircase leads up. */
function castleHill() {
  const back = CASTLE.z - CASTLE.rz
  const front = CASTLE.z + CASTLE.rz
  const side = CASTLE.rx + CASTLE.slope / 2
  const foot = front + CASTLE.slope / 2
  const box = (minx: number, maxx: number, minz: number, maxz: number) =>
    new Collider({
      kind: 'hill',
      minx,
      maxx,
      minz,
      maxz,
      miny: 0,
      maxy: CASTLE.h,
      map: false,
    })
  return [
    box(-side, side, back, front),
    box(-side, -STAIRS, front, foot),
    box(STAIRS, side, front, foot),
  ]
}

export class KingdomMap implements WorldGeneratorLike {
  #plan: ReturnType<typeof planKingdom> | null = null

  /** Builds the plan ahead of the first run. */
  async load(_seed?: string): Promise<void> {
    this.#plan ??= planKingdom()
  }

  generate(seed: unknown): WorldGeneration {
    this.#plan ??= planKingdom()
    const colliders = [
      ...solidBoxes(this.#plan.boxes).map(
        ({ x, y, z, w, h, d }) =>
          new Collider({
            minx: x - w / 2,
            maxx: x + w / 2,
            miny: y,
            maxy: y + h,
            minz: z - d / 2,
            maxz: z + d / 2,
          }),
      ),
      ...propBoxes(this.#plan.props).map((box) => new Collider(box)),
      ...gates(),
      ...castleHill(),
      // The back of the throne of the king.
      new Collider({
        minx: BOSS.throne.x - 2.2,
        maxx: BOSS.throne.x + 2.2,
        miny: 0,
        maxy: 6,
        minz: BOSS.throne.z - 2.4,
        maxz: BOSS.throne.z - 1.6,
      }),
    ]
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
