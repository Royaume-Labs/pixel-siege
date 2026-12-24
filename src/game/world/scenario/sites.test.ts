import { describe, expect, it } from 'vitest'
import { SeededRandom } from '../../core/rng.ts'
import { BIOMES } from './biomes.ts'
import { CATALOGUE, planSites } from './sites.ts'

const BLOCKS = Array.from({ length: 30 }, (_, index) => ({
  minx: index * 80,
  maxx: index * 80 + 64,
  minz: 0,
  maxz: 40,
}))
const plan = (seed: number, biome = 'city') =>
  planSites({
    rng: new SeededRandom(seed),
    biome,
    blocks: BLOCKS,
    height: 6,
  })

describe('sites', () => {
  it('rebuilds the same sites from the same stream', () => {
    expect(plan(1).sites).toEqual(plan(1).sites)
  })

  it('gives different maps different sites, crime scenes not always', () => {
    const maps = Array.from({ length: 12 }, (_, seed) =>
      plan(seed).sites.map((site) => site.id),
    )
    expect(new Set(maps.map((ids) => ids.join())).size).toBe(12)
    const scenes = maps.map(
      (ids) => ids.filter((id) => id === 'crime-scene').length,
    )
    expect(Math.min(...scenes)).toBe(0)
    expect(Math.max(...scenes)).toBe(2)
  })

  it('keeps every item inside its block', () => {
    for (const [index, site] of plan(3).sites.entries()) {
      const block = BLOCKS[index]
      for (const item of site.items) {
        // The origin of a shell is a corner: allow its size around.
        expect(item.x, site.id).toBeGreaterThan(block.minx - 30)
        expect(item.x, site.id).toBeLessThan(block.maxx + 30)
      }
    }
  })

  it('keeps crime scene models to crime scenes', () => {
    for (const seed of [1, 2, 3, 4]) {
      for (const site of plan(seed).sites) {
        if (site.id === 'crime-scene') continue
        const crime = site.items.filter((i) => i.model.startsWith('37-'))
        expect(crime, site.id).toEqual([])
      }
    }
  })

  it('places every model that is not a building part, across seeds', () => {
    const biomes = BIOMES.map((biome) => biome.id)
    const blocks = Array.from({ length: 24 }, (_, i) => ({
      minx: i * 80,
      maxx: i * 80 + 70,
      minz: 0,
      maxz: 46,
    }))
    const left = new Set(CATALOGUE.map((entry) => entry.id))
    for (let seed = 0; seed < 2100 && left.size > 0; seed++) {
      const biome = biomes[seed % biomes.length]
      const rng = new SeededRandom(seed)
      for (const site of planSites({ rng, biome, blocks, height: 0 }).sites) {
        for (const item of site.items) left.delete(item.model)
      }
    }
    expect([...left]).toEqual([])
  }, 120000)
})
