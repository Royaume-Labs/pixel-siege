import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { SeededRandom } from '../../core/rng.ts'
import { DIFFICULTIES } from '../../data/difficulties.ts'
import { WEAPONS } from '../../data/weapons.ts'
import { LootSystem } from './loot-system.ts'
import { pickWeaponId, rollChestContent, tierCap } from './loot-rolls.ts'
import type { ChestSpot } from '../../world/scenario/types.ts'

/** A house with one spot and a tower with eight, on a 640 m map. */
const SPOTS: ChestSpot[] = [
  { x: 10, z: 10, inside: true, style: 'home', structureId: 'house' },
  ...Array.from({ length: 8 }, (_, i) => ({
    x: 30 + i,
    z: 30,
    inside: true,
    style: 'bank' as const,
    structureId: 'tower',
  })),
]

function place(players: number, seed = 1) {
  const rng = new SeededRandom(seed)
  const loot = new LootSystem({
    events: new EventBus(),
    world: {
      heightAt: () => 0,
      chestSpots: SPOTS,
      spawnManager: { isFreeSpot: vi.fn(() => true) } as never,
      layout: {},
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
  const squareOf = ({ x, z }: { x: number; z: number }) =>
    `${Math.floor((x + 320) / 160)},${Math.floor((z + 320) / 160)}`

  it('gives every square of the map its chests, more with more players', () => {
    const solo = place(1)
    const squares = new Map<string, number>()
    for (const chest of solo) {
      squares.set(squareOf(chest), (squares.get(squareOf(chest)) ?? 0) + 1)
    }
    expect(squares.size).toBe(16)
    for (const count of squares.values())
      expect(count).toBeGreaterThanOrEqual(2)
    expect(place(8).length).toBeGreaterThan(solo.length)
  })

  it('holds more in a large building, and not always at the same spots', () => {
    const inTower = (seed: number) =>
      place(1, seed)
        .filter((chest) => chest.style === 'bank')
        .map((chest) => chest.x)
        .sort()
    expect(inTower(1).length).toBeGreaterThanOrEqual(4)
    expect(inTower(1).length).toBeLessThan(8)
    expect(
      new Set([1, 2, 3, 4].map((seed) => inTower(seed).join())).size,
    ).toBeGreaterThan(1)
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
    const types = new Set(
      Array.from(
        { length: 200 },
        () =>
          rollChestContent(() => rng.next(), {
            loot: 1,
            wave: 1,
            style: 'medical',
          }).type,
      ),
    )
    expect(types).toEqual(new Set(['health', 'maxhp', 'shield']))
  })
})
