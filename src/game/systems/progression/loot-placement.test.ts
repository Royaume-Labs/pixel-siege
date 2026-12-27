import { describe, expect, it } from 'vitest'
import { EventBus } from '@/game/core/event-bus'
import { SeededRandom } from '@/game/core/rng'
import { DIFFICULTIES } from '@/game/data/difficulties'
import { WEAPONS } from '@/game/data/weapons'
import { SpawnManager } from '@/game/world/spawn-manager'
import { pickWeaponId, rollChestContent, tierCap } from '@/game/systems/progression/loot-rolls'
import { LootSystem } from '@/game/systems/progression/loot-system'

/** The chests of a map of 640 m without a wall. */
function place(players: number) {
  const rng = new SeededRandom(1)
  const loot = new LootSystem({
    events: new EventBus(),
    world: {
      heightAt: () => 0,
      spawnManager: new SpawnManager({ halfExtent: 320 }),
      halfExtent: 320,
      spawn: { x: 0, z: 0 },
    },
    context: () => null,
    difficulty: DIFFICULTIES.normal,
    random: () => rng.next(),
    wave: () => 1,
  })
  loot.placeChests(players)
  return loot.chests
}

describe('chest placement', () => {
  it('gives every square of the map its chests, more with more players', () => {
    const solo = place(1)
    const squares = new Map<string, number>()

    for (const { x, z } of solo) {
      const square = [x, z].map((at) => Math.floor((at + 320) / 160)).join()
      squares.set(square, (squares.get(square) ?? 0) + 1)
    }

    expect(squares.size).toBe(16)

    for (const count of squares.values()) {
      expect(count).toBeGreaterThanOrEqual(2)
    }

    expect(place(8).length).toBeGreaterThan(solo.length)
  })
})

describe('chest loot', () => {
  const tierOf = (id: string) => WEAPONS.find((row) => row.id === id)!.tier ?? 0

  it('hands out no weapon above the tier of the wave', () => {
    const rng = new SeededRandom(7)

    for (const wave of [1, 5, 12]) {
      for (let draw = 0; draw < 200; draw++) {
        const id = pickWeaponId(() => rng.next(), wave, 'military')
        expect(tierOf(id)).toBeLessThanOrEqual(tierCap(wave))
      }
    }

    expect(tierCap(1)).toBe(1)
    expect(tierCap(40)).toBe(4)
  })

  it('fills a chest from the table of its place', () => {
    const rng = new SeededRandom(9)
    const context = { loot: 1, wave: 1, style: 'medical' } as const
    const draws = Array.from({ length: 200 }, () => rollChestContent(() => rng.next(), context).type)
    expect(new Set(draws)).toEqual(new Set(['health', 'maxhp', 'shield']))
  })
})
