import { describe, expect, it } from "vitest"
import { BOOSTS, boostOf } from "@/game/data/boosts"
import { CRATES, crateContents, crateValue, openCrate, type CrateContentItem, type CrateDefinition, type CrateDrop, type CrateDropKind, type CrateId } from "@/game/data/crates"
import { expectDeeplyFrozen } from "@/game/data/frozen.test-helper"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { CHEST_STYLES } from "@/game/data/loot-models"
import { finishesOf, finishOf } from "@/game/data/shot-finishes"
import { COMMON_SKIN, SKIN_RARITIES, skinKey, skinOf, skinPrice, skinsOf, type SkinRarity } from "@/game/data/skins"
import { piecePrice, rarityOfPiece, WARDROBE_COLLECTIONS } from "@/game/data/wardrobe"

const WEAPONS = Object.keys(KINGDOM_ARMS)
const RARITIES: readonly SkinRarity[] = ["common", "rare", "epic", "legendary"]

/** Share of an item by kind, in the order they are drawn. */
const KINDS: readonly (readonly [kind: CrateDropKind, share: number])[] = [
  ["skin", 0.55],
  ["piece", 0.1],
  ["boost", 0.15],
  ["finish", 0.2],
]

/** The most items one opening gives. */
const MOST = 3

/** A weapon the skin `id` is sold under. */
const carrierOf = (id: string): string => WEAPONS.find((weapon) => skinOf(weapon, id))!

const crateOf = (id: CrateId): CrateDefinition => CRATES.find((crate) => crate.id === id)!

const row = (crate: CrateId, rarity: SkinRarity, kind: CrateDropKind) => crateContents(crate).find((entry) => entry.rarity === rarity && entry.kind === kind)!

/** The id and the weapon of the item a draw lands on in a row. */
const itemAt = (crate: CrateId, rarity: SkinRarity, kind: CrateDropKind, draw: number): Pick<CrateDrop, "id" | "weapon"> => {
  const { items } = row(crate, rarity, kind)
  const { id, weapon } = items[Math.min(items.length - 1, Math.floor(draw * items.length))]!
  return { id, weapon }
}

/** Draws from 0 to 1 out of a seed: the same seed gives the same draws. */
const stream = (seed: number) => {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

/** Hands out the given draws in turn and refuses one more; `taken` says how many went. */
const queue = (values: number[]) => {
  let taken = 0
  const draw = (): number => {
    const value = values[taken]
    taken += 1

    if (value === undefined) throw new Error(`Draw ${taken} was never given`)

    return value
  }
  return {
    draw,
    taken: () => taken,
  }
}

/** Whether a drop names a skin of its weapon, a piece or a finish of its rarity, or the boost of its crate. */
const isReal = (drop: CrateDrop, crate: CrateDefinition): boolean => {
  const { kind, id, rarity, weapon } = drop

  if (kind === "boost") return weapon === null && id === crate.boost
  if (kind === "piece") return weapon === null && rarityOfPiece(id) === rarity
  if (kind === "finish") return weapon === null && finishOf(id)?.rarity === rarity

  if (weapon === null) {
    const universal = skinOf(carrierOf(id), id)
    return universal?.universal === true && universal.rarity === rarity
  }

  const skin = skinOf(weapon, id)
  return !!skin && !skin.universal && skin.rarity === rarity
}

/** Whether a drop is one of the items the row of its rarity and kind lists. */
const isListed = (drop: CrateDrop, crate: CrateDefinition): boolean =>
  row(crate.id, drop.rarity, drop.kind)?.items.some(({ id, weapon }) => id === drop.id && weapon === drop.weapon) ?? false

/** Price in ROY of what an item is worth: a skin for its weapon, a piece, a boost; a finish has no price of its own and counts as a skin of its rarity. */
const sticker = (kind: CrateDropKind, { id, weapon }: Pick<CrateContentItem, "id" | "weapon">, rarity: SkinRarity): number => {
  if (kind === "skin") return skinPrice(weapon ?? carrierOf(id), id)!
  if (kind === "piece") return piecePrice(id)!
  if (kind === "finish") return SKIN_RARITIES[rarity].price

  return boostOf(id)!.price
}

/** What the items of an opening are worth together. */
const worthOf = (drops: readonly CrateDrop[]): number => drops.reduce((sum, drop) => sum + sticker(drop.kind, drop, drop.rarity), 0)

/** What one item of a crate is worth on average, over everything it can be. */
const itemValue = (crate: CrateDefinition): number =>
  crateContents(crate.id).reduce(
    (sum, { rarity, kind, chance, items }) => sum + (chance / 100) * (items.reduce((total, item) => total + sticker(kind, item, rarity), 0) / items.length),
    0,
  )

/** The items an opening of a crate gives on average, from its bonus shares. */
const itemsPerOpening = ({ bonus: { second, third } }: CrateDefinition): number => 1 + second + second * third

/** The most and the least one opening of a crate can give, over everything its listing holds. */
const edgesOf = (crate: CrateDefinition): [best: number, worst: number] => {
  const prices = crateContents(crate.id).flatMap(({ rarity, kind, items }) => items.map((item) => sticker(kind, item, rarity)))
  return [Math.max(...prices) * MOST, Math.min(...prices)]
}

describe("crates", () => {
  it("sells three crates, from the cheapest, each on a chest of the owner, its bonuses readier as it is dearer", () => {
    expect(CRATES.map(({ id, name, model, price, bonus, odds, boost }) => [id, name, model, price, bonus, odds, boost])).toEqual([
      [
        "kingdom",
        "COFFRE ROYAUME",
        "kingdom",
        750,
        { second: 0.55, third: 0.18 },
        { common: 0.85, rare: 0.13, epic: 0.02, legendary: 0 },
        "xp-30",
      ],
      [
        "noble",
        "COFFRE NOBLE",
        "noble",
        1_500,
        { second: 0.62, third: 0.34 },
        { common: 0.55, rare: 0.35, epic: 0.09, legendary: 0.01 },
        "xp-60",
      ],
      [
        "royal",
        "COFFRE ROYAL",
        "royal",
        4_000,
        { second: 0.69, third: 0.48 },
        { common: 0.2, rare: 0.45, epic: 0.25, legendary: 0.1 },
        "xp-180",
      ],
    ])

    for (const crate of CRATES) {
      expect(CHEST_STYLES).toContain(crate.model)
      expect(BOOSTS[crate.boost]).toBeDefined()
      expect(Object.values(crate.odds).reduce((sum, share) => sum + share, 0)).toBeCloseTo(1)
      expect(crate.bonus.second).toBeGreaterThanOrEqual(0)
      expect(crate.bonus.second).toBeLessThanOrEqual(1)
      expect(crate.bonus.third).toBeGreaterThanOrEqual(0)
      expect(crate.bonus.third).toBeLessThanOrEqual(1)
    }

    const [kingdom, noble, royal] = CRATES

    expect(noble!.bonus.second).toBeGreaterThan(kingdom!.bonus.second)
    expect(royal!.bonus.second).toBeGreaterThan(noble!.bonus.second)
    expect(noble!.bonus.third).toBeGreaterThan(kingdom!.bonus.third)
    expect(royal!.bonus.third).toBeGreaterThan(noble!.bonus.third)

    expectDeeplyFrozen(CRATES)
  })

  it("gives one item for sure, a second one below its share, a third only once the second came", () => {
    const none = () => false
    const skin = { kind: "skin", rarity: "common", id: "desert-royal", weapon: "rifle" }
    const piece = { kind: "piece", rarity: "rare", ...itemAt("kingdom", "rare", "piece", 0.5) }
    const boost = { kind: "boost", id: "xp-30", rarity: "epic", weapon: null }

    // Royaume: a second below 0.55, a third below 0.18. An item costs three draws, a try one.
    const one = queue([0.2, 0.2, 0, 1])

    expect(openCrate("kingdom", one.draw, none)).toEqual([skin])
    expect(one.taken()).toBe(4)

    const two = queue([0.2, 0.2, 0, 0.549, 0.9, 0.6, 0.5, 1])

    expect(openCrate("kingdom", two.draw, none)).toEqual([skin, piece])
    expect(two.taken()).toBe(8)

    const three = queue([0.2, 0.2, 0, 0.549, 0.9, 0.6, 0.5, 0.179, 0.995, 0.75, 0.999])

    expect(openCrate("kingdom", three.draw, none)).toEqual([skin, piece, boost])
    expect(three.taken()).toBe(11)
  })

  it("tries for a third only once the second came, and never on a share reached", () => {
    const none = () => false
    const skin = { kind: "skin", rarity: "common", id: "desert-royal", weapon: "rifle" }
    const piece = { kind: "piece", rarity: "rare", ...itemAt("kingdom", "rare", "piece", 0.5) }

    // The draw after the reached share would give a third: it is never looked at.
    const reached = queue([0.2, 0.2, 0, 0.55, 0, 0, 0])

    expect(openCrate("kingdom", reached.draw, none)).toEqual([skin])
    expect(reached.taken()).toBe(4)

    const pair = queue([0.2, 0.2, 0, 0, 0.9, 0.6, 0.5, 0.18])

    expect(openCrate("kingdom", pair.draw, none)).toEqual([skin, piece])
    expect(pair.taken()).toBe(8)

    // The same luck gives Royal a second item and Royaume none: the shares are the crate's.
    const shy = queue([0.2, 0.2, 0, 0.6])

    expect(openCrate("kingdom", shy.draw, none)).toHaveLength(1)

    const keen = queue([0.2, 0.2, 0, 0.6, 0.2, 0.2, 0, 1])

    expect(openCrate("royal", keen.draw, none)).toHaveLength(2)
  })

  it("lands a queued draw on the right rarity, the right kind and the right item", () => {
    const none = () => false

    expect(openCrate("kingdom", queue([0.9, 0.6, 0.5, 1]).draw, none)).toEqual([{ kind: "piece", rarity: "rare", ...itemAt("kingdom", "rare", "piece", 0.5) }])

    expect(openCrate("royal", queue([0.1, 0.95, 0, 1]).draw, none)).toEqual([{ kind: "finish", id: "ember", rarity: "common", weapon: null }])

    expect(openCrate("royal", queue([0.6, 0.3, 1, 1]).draw, none)).toEqual([{ kind: "skin", rarity: "rare", ...itemAt("royal", "rare", "skin", 1) }])

    expect(openCrate("royal", queue([0.95, 0.7, 0.999, 1]).draw, none)).toEqual([{ kind: "boost", id: "xp-180", rarity: "legendary", weapon: null }])

    // On a boundary a roll lands on the rarer side; at the end of the range, on the dearest item the crate holds.
    expect(openCrate("kingdom", queue([1, 1, 1, 1]).draw, none)).toEqual([{ kind: "finish", id: "brimstone", rarity: "epic", weapon: null }])

    expect(openCrate("kingdom", queue([0.85, 0.55, 1, 1]).draw, none)).toEqual([{ kind: "piece", rarity: "rare", ...itemAt("kingdom", "rare", "piece", 1) }])

    expect(openCrate("kingdom", queue([0.98, 0.65, 0.5, 1]).draw, none)).toEqual([{ kind: "boost", id: "xp-30", rarity: "epic", weapon: null }])
  })

  it("gives every item of every row the same odds, and nothing outside the rows", () => {
    for (const crate of CRATES) {
      let reached = 0

      for (const rarity of RARITIES) {
        const from = reached
        reached += crate.odds[rarity]

        if (crate.odds[rarity] === 0) continue

        let kindReached = 0

        for (const [kind, share] of KINDS) {
          const kindFrom = kindReached
          kindReached += share
          const { items } = row(crate.id, rarity, kind)

          expect(items.length).toBeGreaterThan(0)

          for (let index = 0; index < items.length; index += 1) {
            const drops = openCrate(crate.id, queue([(from + reached) / 2, (kindFrom + kindReached) / 2, (index + 0.5) / items.length, 1]).draw, () => false)

            expect(drops).toEqual([{ kind, rarity, id: items[index]!.id, weapon: items[index]!.weapon }])
          }
        }
      }
    }
  })

  it("gives the boost of the crate, of the rarity drawn, for a skin, a piece or a finish the player owns, never ROY", () => {
    const none = () => false
    const skin = { kind: "skin", rarity: "common", id: "desert-royal", weapon: "rifle" }
    const boost = { kind: "boost", id: "xp-30", rarity: "common", weapon: null }

    // The sure item, owned already: the boost alone.
    expect(openCrate("kingdom", queue([0.2, 0.2, 0, 1]).draw, ({ id }) => id === "desert-royal")).toEqual([boost])

    // Inside one opening, an `isOwned` that learns what came out turns a second identical item into the boost.
    const twice = [0.2, 0.2, 0, 0, 0.2, 0.2, 0, 1]

    expect(openCrate("kingdom", queue(twice).draw, none)).toEqual([skin, skin])

    const held = new Set<string>()
    const learning = ({ kind, id, weapon }: CrateDrop) => {
      const item = `${kind}:${weapon ?? ""}:${id}`
      const known = held.has(item)
      held.add(item)
      return known
    }

    expect(openCrate("kingdom", queue(twice).draw, learning)).toEqual([skin, boost])

    // Everything owned: each skin, piece and finish comes as the boost, the bonus items like the sure one.
    for (const crate of CRATES) {
      const draw = stream(3)
      const asked: CrateDrop[] = []
      const drops = Array.from({ length: 50 }, () => openCrate(crate.id, draw, (drop) => (asked.push(drop), true))).flat()

      for (const drop of drops) expect(drop).toEqual({ kind: "boost", id: crate.boost, rarity: expect.any(String), weapon: null })

      expect(new Set(asked.map(({ kind }) => kind))).toEqual(new Set(["skin", "piece", "finish"]))

      // More items than openings were asked of: the bonus items went through `isOwned` too.
      expect(asked.length).toBeGreaterThan(50)
    }

    // A skin owned leaves the pieces, the boosts and the finishes.
    const kinds = new Set<CrateDropKind>()
    const draw = stream(11)

    for (let opening = 0; opening < 50; opening += 1) {
      for (const drop of openCrate("royal", draw, ({ kind }) => kind === "skin")) kinds.add(drop.kind)
    }

    expect(kinds.has("skin")).toBe(false)
    expect(kinds.has("boost")).toBe(true)
    expect(kinds.has("finish")).toBe(true)
  })

  it("opens a crate into one to three items, each a real item among those its row lists", () => {
    for (const crate of CRATES) {
      const draw = stream(7)
      const lengths = new Set<number>()

      for (let opening = 0; opening < 500; opening += 1) {
        const drops = openCrate(crate.id, draw, () => false)

        expect(drops.length).toBeGreaterThanOrEqual(1)
        expect(drops.length).toBeLessThanOrEqual(MOST)
        lengths.add(drops.length)

        for (const drop of drops) {
          expect(isReal(drop, crate)).toBe(true)
          expect(isListed(drop, crate)).toBe(true)
        }
      }

      expect(lengths).toEqual(new Set([1, 2, 3]))
    }
  })

  it("never drops the base skin, and nothing but a skin, a piece, a boost or a finish", () => {
    const kinds = new Set<CrateDropKind>()

    for (const crate of CRATES) {
      for (const { kind, items } of crateContents(crate.id)) {
        kinds.add(kind)
        expect(items.length).toBeGreaterThan(0)

        for (const { id } of items) expect(id).not.toBe(COMMON_SKIN)
      }
    }

    expect([...kinds].sort()).toEqual(["boost", "finish", "piece", "skin"])
  })

  it("says what an opening is worth: its average against its price, the most and the least it can give", () => {
    const worth: [CrateId, number, number, number][] = [
      ["kingdom", 750, 1.65, 529],
      ["noble", 1_500, 1.83, 1_064],
      ["royal", 4_000, 2.02, 2_659],
    ]

    for (const [id, price, items, average] of worth) {
      const crate = crateOf(id)
      const value = crateValue(id)

      expect(value.price).toBe(price)
      expect(itemsPerOpening(crate)).toBeCloseTo(items, 2)

      // The average is the value of one item, enumerated by hand here, times the items an opening gives.
      const opening = itemValue(crate) * itemsPerOpening(crate)

      expect(Math.abs(value.average - average)).toBeLessThan(1)
      expect(value.average).toBe(Math.round(opening))

      const [best, worst] = edgesOf(crate)

      expect(value.best).toBe(best)
      expect(value.worst).toBe(worst)
      expect(value.worst).toBeLessThanOrEqual(value.average)
      expect(value.average).toBeLessThanOrEqual(value.best)
    }

    expect(CRATES.map(({ id }) => crateValue(id)).map(({ price, average, best, worst }) => [price, average, best, worst])).toEqual([
      [750, 529, 18_000, 120],
      [1_500, 1_064, 45_000, 120],
      [4_000, 2_659, 45_000, 120],
    ])
  })

  it("counts the openings that lose and the ones that win, as the crate really gives them", () => {
    // The bank wins at least four openings in five, as generous as that allows.
    const bank: [CrateId, number, number][] = [
      ["kingdom", 0.804, 0.196],
      ["noble", 0.803, 0.197],
      ["royal", 0.802, 0.198],
    ]

    for (const [id, loss, win] of bank) {
      const crate = crateOf(id)
      const { lossChance, winChance } = crateValue(id)

      expect(lossChance).toBe(loss)
      expect(winChance).toBe(win)
      expect(lossChance).toBeGreaterThanOrEqual(0.8)
      expect(lossChance + winChance).toBeCloseTo(1, 10)
      expect(Math.round(lossChance * 1000) / 1000).toBe(lossChance)

      // Over many openings, what comes out loses about as often as is said, and is worth about its average.
      const draw = stream(13)
      const openings = 40_000
      let losses = 0
      let won = 0

      for (let opening = 0; opening < openings; opening += 1) {
        const worth = worthOf(openCrate(crate.id, draw, () => false))

        if (worth < crate.price) losses += 1
        won += worth
      }

      expect(Math.abs(losses / openings - lossChance)).toBeLessThan(0.01)
      expect(Math.abs(won / openings - crateValue(crate.id).average)).toBeLessThan(0.03 * crateValue(crate.id).average)
    }
  })

  it("makes what a crate is worth once, frozen", () => {
    for (const crate of CRATES) {
      expect(crateValue(crate.id)).toBe(crateValue(crate.id))
      expectDeeplyFrozen(crateValue(crate.id))
    }

    expect(() => crateValue("nope" as CrateId)).toThrow(RangeError)
  })

  it("lists what one item can be, a row per rarity and kind, with shares that sum to a hundred percent", () => {
    for (const crate of CRATES) {
      const contents = crateContents(crate.id)
      const possible = RARITIES.filter((rarity) => crate.odds[rarity] > 0)

      expect(contents.map(({ rarity, kind }) => [rarity, kind])).toEqual(possible.flatMap((rarity) => KINDS.map(([kind]) => [rarity, kind])))
      expect(contents.reduce((sum, { chance }) => sum + chance, 0)).toBeCloseTo(100)

      for (const { rarity, kind, chance } of contents) {
        expect(chance).toBeCloseTo(crate.odds[rarity] * KINDS.find(([name]) => name === kind)![1] * 100, 2)
      }
    }

    expect(crateContents("kingdom").some(({ rarity }) => rarity === "legendary")).toBe(false)
    expect(row("royal", "legendary", "finish")).toEqual({
      rarity: "legendary",
      kind: "finish",
      chance: 2,
      items: [
        { id: "aurora", name: "Aurore", weapon: null },
        { id: "storm", name: "Tempête", weapon: null },
        { id: "abyss", name: "Abîme", weapon: null },
      ],
    })
    expect(row("kingdom", "epic", "boost").items).toEqual([{ id: "xp-30", name: "BOOST XP 30 MIN", weapon: null }])
  })

  it("holds every skin for sale once, a universal one as universal, under the name of the catalogue", () => {
    const skins = (crate: CrateId) =>
      crateContents(crate).flatMap(({ rarity, kind, items }) => (kind === "skin" ? items.map((item) => ({ rarity, ...item })) : []))

    for (const crate of CRATES) {
      const held = new Set(skins(crate.id).map(({ id, weapon }) => `${weapon ?? "*"}:${id}`))
      // Every skin for sale, of a rarity the crate can land on.
      const sold = new Set(
        WEAPONS.flatMap((weapon) =>
          skinsOf(weapon)
            .filter(({ id, rarity }) => id !== COMMON_SKIN && crate.odds[rarity] > 0)
            .map((skin) => skinKey(weapon, skin.id)),
        ),
      )

      expect([...held].sort()).toEqual([...sold].sort())

      for (const { id, name, weapon, rarity } of skins(crate.id)) {
        const skin = skinOf(weapon ?? carrierOf(id), id)!

        expect(name).toBe(skin.name)
        expect(rarity).toBe(skin.rarity)
        expect(weapon === null).toBe(!!skin.universal)
      }
    }

    expect(skins("royal").filter(({ id }) => id === "solid-gold")).toEqual([{ id: "solid-gold", name: "Or Massif", weapon: null, rarity: "legendary" }])
  })

  it("holds every piece for sale but the exclusive ones, and every finish, under their names", () => {
    const pieces = crateContents("royal")
      .filter(({ kind }) => kind === "piece")
      .flatMap(({ items }) => items)
    const sold = WARDROBE_COLLECTIONS.flatMap(({ pieces }) => pieces).filter(({ id }) => {
      const rarity = rarityOfPiece(id)
      return !!rarity && rarity !== "exclusive"
    })

    expect(pieces.map(({ id }) => id).sort()).toEqual(sold.map(({ id }) => id).sort())

    for (const piece of sold) expect(pieces.find(({ id }) => id === piece.id)).toEqual({ id: piece.id, name: piece.name, weapon: null })

    for (const rarity of RARITIES) {
      expect(row("royal", rarity, "finish").items).toEqual(finishesOf(rarity).map(({ id, name }) => ({ id, name, weapon: null })))
    }
  })

  it("gives the same items for the same draws, and never more than three", () => {
    const values = Array.from({ length: 11 }, (_, at) => (at + 0.5) / 11)
    const owned = (drop: CrateDrop) => drop.kind === "finish"

    for (const crate of CRATES) {
      const first = queue(values)
      const second = queue(values)
      const drops = openCrate(crate.id, first.draw, owned)

      expect(openCrate(crate.id, second.draw, owned)).toEqual(drops)
      expect(drops.length).toBeLessThanOrEqual(MOST)

      // Three draws an item and one a try at one more: no try once the third came.
      expect(first.taken()).toBe(drops.length === MOST ? 11 : 4 * drops.length)
      expect(second.taken()).toBe(first.taken())
    }
  })

  it("refuses a draw outside 0 to 1, and a crate that does not exist", () => {
    for (const bad of [-0.01, 1.01, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() =>
        openCrate(
          "royal",
          () => bad,
          () => false,
        ),
      ).toThrow(RangeError)

      // The try at a second item is a draw too.
      expect(() => openCrate("royal", queue([0, 0, 0, bad]).draw, () => false)).toThrow(RangeError)
    }

    // The end of the range is the dearest item a crate holds: a legendary never comes out of Royaume.
    expect(
      openCrate(
        "kingdom",
        () => 1,
        () => false,
      ),
    ).toEqual([{ kind: "finish", id: "brimstone", rarity: "epic", weapon: null }])

    expect(() => openCrate("nope" as CrateId, stream(1), () => false)).toThrow(RangeError)
    expect(() => crateContents("nope" as CrateId)).toThrow(RangeError)
  })
})
