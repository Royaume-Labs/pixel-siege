import { describe, expect, it } from 'vitest'
import { ScenarioGenerator } from '../world/scenario/scenario-generator.ts'
import { rollChestContent } from '../systems/progression/loot-rolls.ts'
import { LOOT_SITES, LOOT_TABLES, lootTableGaps } from './loot-sites.ts'

describe('loot sites', () => {
  it('maps every site to contents of the chest table', () => {
    expect(lootTableGaps()).toEqual([])
    expect(
      lootTableGaps({ odd: ['gold'] }, [{ id: 'camp', table: 'none' }]),
    ).toEqual([
      'table "odd": unknown content "gold"',
      'site "camp": unknown table "none"',
    ])
  })

  it('draws only what its table holds', () => {
    for (const [table, types] of Object.entries(LOOT_TABLES)) {
      for (const roll of [0, 0.25, 0.5, 0.75, 0.999]) {
        const { type } = rollChestContent(() => roll, {
          loot: 1,
          wave: 1,
          table,
        })
        expect(types).toContain(type)
      }
    }
  })

  it('puts camps on the map, each with its props and its chest', () => {
    const map = new ScenarioGenerator().generate('CAMPS')
    const ids = new Set(LOOT_SITES.map((site) => site.id))
    const camps = map.layout.sites.filter((site) => ids.has(site.id))
    const spots = map.chestSpots.filter((spot) => spot.table)

    expect(camps.length).toBeGreaterThan(0)
    expect(spots.map(({ x, z }) => [x, z])).toEqual(
      camps.map(({ x, z }) => [x, z]),
    )
    for (const camp of camps) expect(camp.items.length).toBeGreaterThan(0)
    expect(new ScenarioGenerator().generate('CAMPS').chestSpots).toEqual(
      map.chestSpots,
    )
  })
})
