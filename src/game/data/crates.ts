/*
 * The three crates of the shop, sold for ROY. Each is one of the chests of the
 * owner and gives one item for sure, a second and a third by luck: a weapon
 * skin, a piece of the wardrobe, an XP boost or a finish of shot, of a rarity
 * drawn apart from the kind. The server alone opens a crate, with its own
 * draw, and says what came out; the browser lists what a crate can hold and
 * shows the items of the server.
 */
import { deepFreeze } from "@/shared/utils/deep-freeze"
import { BOOSTS, boostOf, type BoostId } from "@/game/data/boosts"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { SHOT_FINISHES } from "@/game/data/shot-finishes"
import { COMMON_SKIN, SKIN_RARITIES, skinKey, skinPrice, skinsOf, type SkinDefinition, type SkinRarity } from "@/game/data/skins"
import { WARDROBE_COLLECTIONS, piecePrice, rarityOfPiece } from "@/game/data/wardrobe"

export type CrateId = "kingdom" | "noble" | "royal"

/** What an opening may add to its one sure item. */
export interface CrateBonus {
  /** Share of a second item. */
  second: number
  /** Share of a third item, tried only once the second came. */
  third: number
}

export interface CrateDefinition {
  id: CrateId
  /** Display name (French). */
  name: string
  /** Chest of the owner the crate is shown as, `loot/chest-<model>` for the showcase. */
  model: "kingdom" | "noble" | "royal"
  /** Price in ROY, charged by the server. */
  price: number
  bonus: CrateBonus
  /** Share of an item by rarity; the shares sum to 1. */
  odds: Readonly<Record<SkinRarity, number>>
  /** The boost the crate drops, and what a duplicate becomes. */
  boost: BoostId
}

export const CRATES: readonly CrateDefinition[] = deepFreeze([
  {
    id: "kingdom",
    name: "COFFRE ROYAUME",
    model: "kingdom",
    price: 750,
    bonus: { second: 0.55, third: 0.18 },
    odds: { common: 0.85, rare: 0.13, epic: 0.02, legendary: 0 },
    boost: "xp-30",
  },
  {
    id: "noble",
    name: "COFFRE NOBLE",
    model: "noble",
    price: 1_500,
    bonus: { second: 0.62, third: 0.34 },
    odds: { common: 0.55, rare: 0.35, epic: 0.09, legendary: 0.01 },
    boost: "xp-60",
  },
  {
    id: "royal",
    name: "COFFRE ROYAL",
    model: "royal",
    price: 4_000,
    bonus: { second: 0.69, third: 0.48 },
    odds: { common: 0.2, rare: 0.45, epic: 0.25, legendary: 0.1 },
    boost: "xp-180",
  },
])

export type CrateDropKind = "skin" | "piece" | "boost" | "finish"

/**
 * Share of an item by kind, drawn apart from its rarity. Another kind is one
 * more name in `CrateDropKind`, one share here and one line in `ITEMS_OF`.
 */
const KIND_SHARES: Readonly<Record<CrateDropKind, number>> = deepFreeze({ skin: 0.55, piece: 0.1, boost: 0.15, finish: 0.2 })

const RARITIES = Object.keys(SKIN_RARITIES) as SkinRarity[]
const KINDS = Object.keys(KIND_SHARES) as CrateDropKind[]

export interface CrateDrop {
  kind: CrateDropKind
  id: string
  rarity: SkinRarity
  /** Weapon of a skin made for one weapon; `null` for a universal skin, a piece, a boost or a finish. */
  weapon: string | null
}

export interface CrateContentItem {
  id: string
  /** Display name (French). */
  name: string
  /** Weapon of a skin made for one weapon; `null` for a universal skin, a piece, a boost or a finish. */
  weapon: string | null
}

export interface CrateContent {
  rarity: SkinRarity
  kind: CrateDropKind
  /** Share of one item, in percent. */
  chance: number
  /** What the roll can give, each with the same odds. */
  items: readonly CrateContentItem[]
}

export interface CrateValue {
  /** Price of the crate in ROY. */
  price: number
  /**
   * The expected value of one opening, in ROY and rounded to the unit: the
   * value of one item, every outcome of `crateContents` at the price of its
   * item (rarity share × kind share × price, a boost whole and a cosmetic at
   * its sticker price), times the items an opening gives on average.
   */
  average: number
  /** The most one opening can give: three items at the dearest one the crate holds. */
  best: number
  /** The least: the one sure item at the cheapest it can be. */
  worst: number
  /**
   * The share of openings whose items together are worth less than the price,
   * every opening the bonus shares make possible counted, rounded to a
   * thousandth. These are the ones the bank wins.
   */
  lossChance: number
  /** The share of all the others: `1 - lossChance`. */
  winChance: number
}

/** The most items one opening gives: the sure one, the second and the third. */
const MOST_ITEMS = 3

type PoolEntry = readonly [rarity: SkinRarity, item: CrateContentItem]

const WEAPONS = Object.keys(KINGDOM_ARMS)

/** One skin of the catalogue as a crate holds it: a universal one as universal. */
const skinEntry = (weapon: string, skin: SkinDefinition): [string, PoolEntry] => [
  skinKey(weapon, skin.id),
  [skin.rarity, { id: skin.id, name: skin.name, weapon: skin.universal ? null : weapon }],
]

/**
 * Every skin for sale, keyed as ownership is written down: a universal skin is
 * one article for every weapon, so it is held once.
 */
const SKIN_ENTRIES: readonly PoolEntry[] = [
  ...new Map(
    WEAPONS.flatMap((weapon) =>
      skinsOf(weapon)
        .filter(({ id }) => id !== COMMON_SKIN)
        .map((skin) => skinEntry(weapon, skin)),
    ),
  ).values(),
]

/** Every piece for sale but the exclusive ones: a mark of rank, which no crate gives. */
const PIECE_ENTRIES: readonly PoolEntry[] = WARDROBE_COLLECTIONS.flatMap(({ pieces }) =>
  pieces.flatMap((piece): PoolEntry[] => {
    const rarity = rarityOfPiece(piece.id)
    return rarity && rarity !== "exclusive" ? [[rarity, { id: piece.id, name: piece.name, weapon: null }]] : []
  }),
)

const FINISH_ENTRIES: readonly PoolEntry[] = SHOT_FINISHES.map((finish): PoolEntry => [finish.rarity, { id: finish.id, name: finish.name, weapon: null }])

/** A pool by rarity, frozen as every table of the game. */
const byRarity = (entries: readonly PoolEntry[]): Readonly<Record<SkinRarity, readonly CrateContentItem[]>> => {
  const of = (rarity: SkinRarity) => entries.filter(([drawn]) => drawn === rarity).map(([, item]) => item)

  return deepFreeze({ common: of("common"), rare: of("rare"), epic: of("epic"), legendary: of("legendary") })
}

const SKIN_ITEMS = byRarity(SKIN_ENTRIES)
const PIECE_ITEMS = byRarity(PIECE_ENTRIES)
const FINISH_ITEMS = byRarity(FINISH_ENTRIES)

const boostItem = (id: BoostId): CrateContentItem => ({ id, name: BOOSTS[id].name, weapon: null })

const BOOST_ITEMS: Readonly<Record<BoostId, readonly CrateContentItem[]>> = deepFreeze({
  "xp-30": [boostItem("xp-30")],
  "xp-60": [boostItem("xp-60")],
  "xp-180": [boostItem("xp-180")],
})

/** What a kind gives for a rarity; the boost is the one of the crate, whatever the rarity. */
const ITEMS_OF: Readonly<Record<CrateDropKind, (crate: CrateDefinition, rarity: SkinRarity) => readonly CrateContentItem[]>> = {
  skin: (_, rarity) => SKIN_ITEMS[rarity],
  piece: (_, rarity) => PIECE_ITEMS[rarity],
  boost: ({ boost }) => BOOST_ITEMS[boost],
  finish: (_, rarity) => FINISH_ITEMS[rarity],
}

/** A weapon each universal skin is sold under, to price it: the price is the same under all of them. */
const CARRIER_OF: ReadonlyMap<string, string> = new Map(
  WEAPONS.flatMap((weapon) => skinsOf(weapon).flatMap(({ id, universal }): [string, string][] => (universal ? [[id, weapon]] : []))),
)

/**
 * What one item of a drop is worth: its price in the shop, in ROY. A boost
 * counts whole; a finish has no price of its own and counts as a skin of its
 * rarity. Everything a crate holds is for sale, so each has a price.
 */
const stickerOf = (kind: CrateDropKind, { id, weapon }: CrateContentItem, rarity: SkinRarity): number => {
  if (kind === "skin") return skinPrice(weapon ?? CARRIER_OF.get(id)!, id)!
  if (kind === "piece") return piecePrice(id)!
  if (kind === "finish") return SKIN_RARITIES[rarity].price

  return boostOf(id)!.price
}

/**
 * A draw of the server: a number from 0 to 1. One outside is refused, not
 * clamped: a broken draw would hand out the best of a crate.
 */
const unit = (draw: number): number => {
  if (!(draw >= 0 && draw <= 1)) throw new RangeError(`The draw of a crate is a number from 0 to 1: "${draw}"`)

  return draw
}

/**
 * The key of `shares` a draw lands on, in the order of `keys`: the first one
 * whose reached share passes the draw, the last possible one at the end of the
 * range. A share of zero is never landed on.
 */
const drawKey = <Key extends string>(keys: readonly Key[], shares: Readonly<Record<Key, number>>, draw: number): Key => {
  const value = unit(draw)
  let sum = 0
  let last = keys[0]

  for (const key of keys) {
    if (shares[key] <= 0) continue

    last = key
    sum += shares[key]

    if (value < sum) return key
  }

  return last
}

/** One of `items`, each with the same odds. */
const drawItem = (items: readonly CrateContentItem[], draw: number): CrateContentItem =>
  items[Math.min(items.length - 1, Math.floor(unit(draw) * items.length))]

const crateOf = (id: CrateId): CrateDefinition => {
  const crate = CRATES.find(({ id: known }) => known === id)

  if (!crate) throw new RangeError(`No crate is called "${id}"`)

  return crate
}

/** One item of a crate: its rarity, its kind, then the item. One the player owns comes as the boost. */
const drawDrop = (crate: CrateDefinition, draw: () => number, isOwned: (drop: CrateDrop) => boolean): CrateDrop => {
  const rarity = drawKey(RARITIES, crate.odds, draw())
  const kind = drawKey(KINDS, KIND_SHARES, draw())
  const { id, weapon } = drawItem(ITEMS_OF[kind](crate, rarity), draw())
  const drop: CrateDrop = { kind, id, rarity, weapon }

  return kind !== "boost" && isOwned(drop) ? { kind: "boost", id: crate.boost, rarity, weapon: null } : drop
}

/**
 * What one opening of a crate gives. Drawn by the server alone, with its own
 * draw: the browser only shows what came back. One item for sure, then one
 * draw for a second below its share, and one for a third below its own only
 * once the second came: three draws an item, one a try. A skin, a piece or a
 * finish the player owns, by `isOwned`, comes as the boost of the crate: never
 * as ROY. `isOwned` is asked of each item in turn as it is drawn, so one that
 * learns what the opening gave turns a second identical item into a boost.
 */
export const openCrate = (crate: CrateId, draw: () => number, isOwned: (drop: CrateDrop) => boolean): CrateDrop[] => {
  const definition = crateOf(crate)
  const drops = [drawDrop(definition, draw, isOwned)]

  if (unit(draw()) >= definition.bonus.second) return drops

  drops.push(drawDrop(definition, draw, isOwned))

  if (unit(draw()) >= definition.bonus.third) return drops

  drops.push(drawDrop(definition, draw, isOwned))

  return drops
}

/**
 * What one item of a crate can be, a row per rarity and kind it can land on:
 * the share of one item, in percent, and what the roll can give. A second or
 * a third item is drawn by the same table. Draws nothing: the screen before
 * buying calls it as it renders.
 */
export const crateContents = (crate: CrateId): CrateContent[] => {
  const definition = crateOf(crate)
  const { odds } = definition

  return RARITIES.filter((rarity) => odds[rarity] > 0).flatMap((rarity) =>
    KINDS.map((kind) => ({ rarity, kind, chance: Math.round(odds[rarity] * KIND_SHARES[kind] * 10_000) / 100, items: ITEMS_OF[kind](definition, rarity) })),
  )
}

/** What one item of a crate is worth, by price: the share of its outcomes sold at each price. */
const worthOf = (crate: CrateDefinition): ReadonlyMap<number, number> => {
  const worth = new Map<number, number>()

  for (const { rarity, kind, chance, items } of crateContents(crate.id)) {
    for (const item of items) {
      const price = stickerOf(kind, item, rarity)
      worth.set(price, (worth.get(price) ?? 0) + chance / 100 / items.length)
    }
  }

  return worth
}

/** The share of the sums of `count` items of a crate that are worth less than its price: every sum of the prices met. */
const losingWith = (worth: ReadonlyMap<number, number>, count: number, price: number): number => {
  let sums = new Map([[0, 1]])

  for (let item = 0; item < count; item += 1) {
    const ofOneMore = new Map<number, number>()

    for (const [sum, share] of sums) {
      for (const [value, chance] of worth) ofOneMore.set(sum + value, (ofOneMore.get(sum + value) ?? 0) + share * chance)
    }

    sums = ofOneMore
  }

  let below = 0

  for (const [sum, share] of sums) if (sum < price) below += share

  return below
}

/** A share rounded to a thousandth. */
const thousandth = (share: number): number => Math.round(share * 1000) / 1000

const openingValue = (crate: CrateDefinition): CrateValue => {
  const { price, bonus } = crate
  const worth = worthOf(crate)
  let sum = 0
  let dearest = 0
  let cheapest = Infinity

  for (const [value, share] of worth) {
    sum += value * share
    dearest = Math.max(dearest, value)
    cheapest = Math.min(cheapest, value)
  }

  const { second, third } = bonus
  const lossChance = thousandth(
    (1 - second) * losingWith(worth, 1, price) + second * (1 - third) * losingWith(worth, 2, price) + second * third * losingWith(worth, 3, price),
  )

  return {
    price,
    average: Math.round(sum * (1 + second + second * third)),
    best: dearest * MOST_ITEMS,
    worst: cheapest,
    lossChance,
    winChance: thousandth(1 - lossChance),
  }
}

/** What an opening of each crate is worth, made once: the screen before buying reads it on each render. */
const CRATE_VALUES: Readonly<Record<CrateId, CrateValue>> = deepFreeze({
  kingdom: openingValue(crateOf("kingdom")),
  noble: openingValue(crateOf("noble")),
  royal: openingValue(crateOf("royal")),
})

/** What an opening of a crate is worth against its price. */
export const crateValue = (crate: CrateId): CrateValue => CRATE_VALUES[crateOf(crate).id]
