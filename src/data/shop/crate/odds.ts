import { BOOSTS } from "@/data/boosts"
import { ARMS } from "@/data/shop/arms"
import { CRATES } from "@/data/shop/crates"
import { SHOT_FINISHES } from "@/data/shop/finishes"
import { skinPrice, skinsOf } from "@/data/shop/skin-offers"
import { SKIN_RARITIES } from "@/data/shop/skins"
import { piecePrice } from "@/data/wardrobe"
import { WARDROBE } from "@/data/wardrobe-catalogue"
import type { Arm, CrateContent, CrateContentItem, CrateDrop, CrateDropKind, CrateId, CrateValue, SkinDefinition, SkinRarity } from "@/types/shop"

/** Share of an item by kind, drawn apart from its rarity. */
export const KIND_SHARES: Readonly<Record<CrateDropKind, number>> = { skin: 0.55, piece: 0.1, boost: 0.15, finish: 0.2 }

/** The most items one opening gives: the sure one, the second and the third. */
const MOST_ITEMS = 3

const RARITY_ORDER = Object.keys(SKIN_RARITIES) as SkinRarity[]
const KINDS = Object.keys(KIND_SHARES) as CrateDropKind[]

type Pool = readonly CrateContentItem[]
type Entry = readonly [rarity: SkinRarity, item: CrateContentItem]

/** A pool of entries by rarity, an item held once. */
const byRarity = (entries: readonly Entry[]): Readonly<Record<SkinRarity, Pool>> => {
  const seen = new Set<string>()
  const unique = entries.filter(([, item]) => {
    const key = `${item.id}:${item.weapon ?? ""}`
    return seen.has(key) ? false : (seen.add(key), true)
  })
  const of = (rarity: SkinRarity) => unique.filter(([drawn]) => drawn === rarity).map(([, item]) => item)
  return {
    common: of("common"),
    rare: of("rare"),
    epic: of("epic"),
    legendary: of("legendary"),
  }
}

const armOf = (id: string): Arm => ARMS.find((arm) => arm.id === id) as Arm

/** A skin where it is held: a universal one under no weapon, so that it counts once. */
const skinEntry = (arm: Arm, skin: SkinDefinition): Entry => [skin.rarity, { id: skin.id, name: skin.name, weapon: skin.universal ? null : arm.id }]

/** Every skin for sale. */
const SKIN_ITEMS = byRarity(ARMS.flatMap((arm) => skinsOf(arm.model).map((skin) => skinEntry(arm, skin))))
/** Every piece for sale but the exclusive ones: a mark of rank, which no crate gives. */
const PIECE_ITEMS = byRarity(
  WARDROBE.filter((collection) => (RARITY_ORDER as string[]).includes(collection.rarity)).flatMap((collection) =>
    collection.pieces
      .filter((piece) => piecePrice(piece.id) !== null)
      .map((piece): Entry => [collection.rarity as SkinRarity, { id: piece.id, name: piece.name, weapon: null }]),
  ),
)
const FINISH_ITEMS = byRarity(SHOT_FINISHES.map((finish): Entry => [finish.rarity, { id: finish.id, name: finish.name, weapon: null }]))
const boostItem = (crate: CrateId): Pool => [{ id: CRATES[crate].boost, name: BOOSTS[CRATES[crate].boost].name, weapon: null }]
const BOOST_ITEMS: Readonly<Record<CrateId, Pool>> = { kingdom: boostItem("kingdom"), noble: boostItem("noble"), royal: boostItem("royal") }

/** What a kind gives for a rarity; the boost is the one of the crate, whatever the rarity. */
const ITEMS_OF: Readonly<Record<CrateDropKind, (crate: CrateId, rarity: SkinRarity) => Pool>> = {
  skin: (_, rarity) => SKIN_ITEMS[rarity],
  piece: (_, rarity) => PIECE_ITEMS[rarity],
  boost: (crate) => BOOST_ITEMS[crate],
  finish: (_, rarity) => FINISH_ITEMS[rarity],
}

/** What one item of a drop is worth in the shop: a boost counts whole, a finish as a skin of its rarity. */
export const stickerOf = (kind: CrateDropKind, item: CrateContentItem, rarity: SkinRarity) => {
  if (kind === "skin") {
    const arm = item.weapon ? armOf(item.weapon) : (ARMS[0] as Arm)
    const skin = skinsOf(arm.model).find((entry) => entry.id === item.id) as SkinDefinition
    return skinPrice(arm, skin)
  }
  if (kind === "piece") return piecePrice(item.id) ?? 0
  if (kind === "finish") return SKIN_RARITIES[rarity].price
  return BOOSTS[item.id as keyof typeof BOOSTS]?.price ?? 0
}

/** What one item of a crate can be, a row per rarity and kind it can land on: its share in percent, and what the roll can give. */
export const crateContents = (crate: CrateId): readonly CrateContent[] => {
  const { odds } = CRATES[crate]
  return RARITY_ORDER.filter((rarity) => odds[rarity] > 0).flatMap((rarity) =>
    KINDS.map((kind) => ({ rarity, kind, chance: Math.round(odds[rarity] * KIND_SHARES[kind] * 10_000) / 100, items: ITEMS_OF[kind](crate, rarity) })),
  )
}

/** What one item of a crate is worth, by price: the share of its outcomes sold at each price. */
const worthOf = (crate: CrateId) => {
  const worth = new Map<number, number>()
  for (const { rarity, kind, chance, items } of crateContents(crate)) {
    for (const item of items) {
      const price = stickerOf(kind, item, rarity)
      worth.set(price, (worth.get(price) ?? 0) + chance / 100 / items.length)
    }
  }
  return worth
}

/** The share of the sums of `count` items of a crate that are worth less than its price. */
const losingWith = (worth: ReadonlyMap<number, number>, count: number, price: number) => {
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

const thousandth = (share: number) => Math.round(share * 1000) / 1000

const openingValue = (crate: CrateId): CrateValue => {
  const { price, bonus } = CRATES[crate]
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

const VALUES = { kingdom: openingValue("kingdom"), noble: openingValue("noble"), royal: openingValue("royal") }

/** What an opening of a crate is worth against its price. */
export const crateValue = (crate: CrateId) => VALUES[crate]

/** A draw of the server: a number from 0 to 1. One outside is refused, not clamped: a broken draw would hand out the best of a crate. */
const unit = (draw: number) => {
  if (!(draw >= 0 && draw <= 1)) throw new RangeError("The draw of a crate is a number from 0 to 1")
  return draw
}

/** The key of `shares` a draw lands on: the first one whose reached share passes the draw. A share of zero is never landed on. */
const drawKey = <Key extends string>(keys: readonly Key[], shares: Readonly<Record<Key, number>>, draw: number): Key => {
  const value = unit(draw)
  let sum = 0
  let last = keys[0] as Key
  for (const key of keys) {
    if (shares[key] <= 0) continue
    last = key
    sum += shares[key]
    if (value < sum) return key
  }
  return last
}

/** One of `items`, each with the same odds. */
const drawItem = (items: Pool, draw: number) => items[Math.min(items.length - 1, Math.floor(unit(draw) * items.length))] as CrateContentItem

/** One item of a crate: its rarity, its kind, then the item. One the player owns comes as the boost. */
const drawDrop = (crate: CrateId, draw: () => number, isOwned: (drop: CrateDrop) => boolean): CrateDrop => {
  const definition = CRATES[crate]
  const rarity = drawKey(RARITY_ORDER, definition.odds, draw())
  const kind = drawKey(KINDS, KIND_SHARES, draw())
  const { id, weapon } = drawItem(ITEMS_OF[kind](crate, rarity), draw())
  const drop: CrateDrop = { kind, id, rarity, weapon }
  return kind !== "boost" && isOwned(drop) ? { kind: "boost", id: definition.boost, rarity, weapon: null } : drop
}

/** What one opening of a crate gives: one item for sure, then one draw for a second below its share, and one for a third below its own only once the second came. */
export const openCrate = (crate: CrateId, draw: () => number, isOwned: (drop: CrateDrop) => boolean): CrateDrop[] => {
  const { bonus } = CRATES[crate]
  const drops = [drawDrop(crate, draw, isOwned)]
  if (unit(draw()) >= bonus.second) return drops
  drops.push(drawDrop(crate, draw, isOwned))
  if (unit(draw()) >= bonus.third) return drops
  drops.push(drawDrop(crate, draw, isOwned))
  return drops
}

/** The skin a drop names, where it is sold: under its weapon, or under the first one for a universal skin. */
export const skinOfDrop = (drop: CrateDrop) => {
  const arm = drop.weapon ? armOf(drop.weapon) : (ARMS[0] as Arm)
  return {
    arm,
    skin: skinsOf(arm.model).find((skin) => skin.id === drop.id) as SkinDefinition,
  }
}
