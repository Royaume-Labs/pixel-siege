import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { SeededRandom } from "@/game/core/rng"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { LOOT, PLACE_LOOT } from "@/game/data/loot"
import { CHEST_STYLES, type ChestStyle } from "@/game/data/loot-models"
import { supplyPrice, weaponPrice } from "@/game/data/pricing"
import { WEAPONS } from "@/game/data/weapons"
import { PLAY } from "@/game/world/royaume/config"
import { chestStyleAt } from "@/game/world/royaume/chests"
import { SpawnManager } from "@/game/world/spawn-manager"
import { pickWeaponId, rollChestContent, tierCap, type ChestContent } from "@/game/systems/progression/loot-rolls"
import { LootSystem } from "@/game/systems/progression/loot-system"

/** The chests of a map of 640 m without a wall. */
const place = (players: number) => {
  const rng = new SeededRandom(1)
  const loot = new LootSystem({
    events: new EventBus(),
    world: {
      heightAt: () => 0,
      spawnManager: new SpawnManager({ halfExtent: 320 }),
      halfExtent: 320,
      spawn: { x: 0, z: 0 },
      chestStyleAt: () => "ordinary",
    },
    context: () => null,
    difficulty: DIFFICULTIES.normal,
    random: () => rng.next(),
    wave: () => 1,
  })
  loot.placeChests(players)
  return loot.chests
}

describe("chest placement", () => {
  it("gives every square of the map its chests, more with more players", () => {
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

  it("gives the weapons of the start to the chests nearest the arrival", () => {
    const chests = place(1).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))
    expect(chests.slice(0, LOOT.chest.guaranteedWeapons).map(({ content }) => content.type)).toEqual(["weapon", "weapon"])
  })
})

const ROLLS = 10_000
/** What a chest held before the chests of the owner, every one of them: half the time a weapon, in ROY at the first wave. */
const BEFORE = 154

/** What a chest holds in ROY at a wave: a weapon at the price of the armoury, a supply at the price of the station. */
const MEDKIT = supplyPrice("medkit", 1)
const GRENADE = supplyPrice("grenade", 1)
const SUPPLY: Readonly<Record<string, number>> = {
  ammo: supplyPrice("ammo", 1),
  health: MEDKIT,
  shield: MEDKIT,
  maxhp: 2 * MEDKIT,
  points: 0,
  grenade: LOOT.chest.grenade * GRENADE,
  medkit: LOOT.chest.medkit * MEDKIT,
}

const value = ({ type, weaponId, rarity }: ChestContent) => (type === "weapon" ? weaponPrice({ id: weaponId!, rarity: rarity! }, 1) : SUPPLY[type]!)

/** Mean value of the chests of a style over ten thousand of them. */
const average = (style: ChestStyle, weapon = false) => {
  const rng = new SeededRandom(42)
  let sum = 0

  for (let i = 0; i < ROLLS; i++) sum += value(rollChestContent(() => rng.next(), { loot: 1, wave: 1, weapon, style }))

  return sum / ROLLS
}

describe("chest loot", () => {
  const tierOf = (id: string) => WEAPONS.find((row) => row.id === id)!.tier ?? 0

  it("hands out no weapon above the tier of the wave", () => {
    const rng = new SeededRandom(7)

    for (const wave of [1, 5, 12]) {
      for (let draw = 0; draw < 200; draw++) {
        const id = pickWeaponId(() => rng.next(), wave, "royal")
        expect(tierOf(id)).toBeLessThanOrEqual(tierCap(wave))
      }
    }

    expect(tierCap(1)).toBe(1)
    expect(tierCap(40)).toBe(4)
  })

  it("fills a chest from the table of its place", () => {
    const rng = new SeededRandom(9)
    const context = { loot: 1, wave: 1, style: "supply" } as const
    const draws = Array.from({ length: 200 }, () => rollChestContent(() => rng.next(), context).type)
    expect(new Set(draws)).toEqual(new Set(Object.keys(PLACE_LOOT.supply)))
  })

  it("keeps the weapons out of the chests of the army and of the stations, even where a weapon is due", () => {
    for (const style of ["military", "supply"] as const) {
      const rng = new SeededRandom(3)
      const types = new Set<string>()

      for (let i = 0; i < ROLLS; i++) types.add(rollChestContent(() => rng.next(), { loot: 1.5, wave: 25, weapon: true, style }).type)

      expect([...types].sort(), style).toEqual(Object.keys(PLACE_LOOT[style]).sort())
    }

    expect(average("ordinary", true)).toBeGreaterThan(average("ordinary"))
  })

  it("holds no more than before, chest for chest", () => {
    const averages = Object.fromEntries(CHEST_STYLES.map((style) => [style, average(style)])) as Record<ChestStyle, number>

    for (const style of CHEST_STYLES) expect(averages[style], style).toBeLessThanOrEqual(BEFORE)

    // The noble and the royal are the richer ones; the zombie one gambles, no better than the common one.
    expect(averages.noble).toBeGreaterThan(averages.ordinary)
    expect(averages.royal).toBeGreaterThan(averages.ordinary)
    expect(averages.zombie).toBeLessThanOrEqual(averages.ordinary * 1.05)

    // Nor over the kingdom, where the town and its common chests are most of the ground.
    let sum = 0
    let count = 0

    for (let x = -PLAY; x < PLAY; x += 20) {
      for (let z = -PLAY; z < PLAY; z += 20) {
        sum += averages[chestStyleAt(x + 10, z + 10)]
        count++
      }
    }

    expect(sum / count).toBeLessThanOrEqual(BEFORE)
  })

  it("follows the loot of the difficulty", () => {
    // Nightmare halves the loot: the rarity of a royal weapon falls with it.
    const rng = new SeededRandom(11)
    const rarities = (loot: number) => {
      let sum = 0
      let weapons = 0

      for (let i = 0; i < ROLLS; i++) {
        const content = rollChestContent(() => rng.next(), { loot, wave: 1, weapon: true, style: "royal" })

        if (content.rarity !== undefined) {
          sum += content.rarity
          weapons++
        }
      }

      return sum / weapons
    }

    expect(rarities(1.5)).toBeGreaterThan(rarities(0.55))
  })
})
