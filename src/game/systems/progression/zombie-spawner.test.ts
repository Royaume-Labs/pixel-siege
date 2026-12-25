import { describe, expect, it } from 'vitest'

import { WAVES } from '../../data/waves.ts'
import { ZOMBIE_ROSTER } from '../../data/zombies/roster.ts'
import { SeededRandom, hashSeed } from '../../core/rng.ts'
import { composeWave, unlockedVariants } from './zombie-spawner.ts'

function stream(seed: string) {
  const rng = new SeededRandom(hashSeed(seed))
  return () => rng.range(0, 1)
}

describe('zombie spawner', () => {
  it('keeps four zombies out of five on the base one, on every wave', () => {
    const random = stream('share')
    for (let wave = 1; wave <= WAVES.total; wave++) {
      for (const total of [8, 46, 100]) {
        const queue = composeWave(wave, total, random)
        expect(queue).toHaveLength(total)
        const variants = queue.filter((kind) => kind !== 'zombie-standard')
        expect(variants).toHaveLength(Math.round(total * 0.2))
      }
    }
  })

  it('only spawns what is unlocked and modelled', () => {
    expect(unlockedVariants(1).map(({ id }) => id)).toEqual(['zombie-runner'])
    expect(unlockedVariants(150).map(({ id }) => id)).toEqual(['zombie-runner'])
    expect(unlockedVariants(500).map(({ id }) => id)).toEqual([
      'zombie-runner',
      'zombie-armored',
      'zombie-mutant',
    ])
  })

  it('has one entry per variant, each with its own wave', () => {
    const ids = ZOMBIE_ROSTER.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    const waves = ZOMBIE_ROSTER.slice(1).map(({ unlockWave }) => unlockWave)
    expect(new Set(waves).size).toBe(waves.length)
  })

  it('is deterministic for a seed', () => {
    expect(composeWave(320, 100, stream('s'))).toEqual(
      composeWave(320, 100, stream('s')),
    )
  })
})
