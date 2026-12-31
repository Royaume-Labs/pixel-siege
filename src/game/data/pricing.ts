/*
 * What a purchase costs. Shared with the server, which decides the ROY price:
 * the game only says what is bought, and at which wave. Everything rises with
 * the wave; what goes on a weapon also rises with its rarity.
 */
import { SUPPLIES, TUNES, type SupplyKind, type TuneStat } from "@/game/data/stations"
import { RARITIES } from "@/game/data/rarities"
import { WEAPONS } from "@/game/data/weapons"

/** What the price of a weapon or of its upgrade depends on. */
export interface PricedWeapon {
  id: string
  /** Index in `RARITIES`: of the weapon sold, or before the upgrade. */
  rarity: number
}

/** Price factor of each type of weapon, 1 for a type left out. */
export const TYPE_FACTORS: Readonly<Record<string, number>> = {
  "CORPS À CORPS": 0.5,
  MÊLÉE: 0.6,
  PISTOLET: 0.6,
  REVOLVER: 0.7,
  "ARME DE JET": 0.7,
  MITRAILLETTE: 0.8,
  "FUSIL À POMPE": 0.9,
  MITRAILLEUSE: 1.2,
  "FUSIL DE PRÉCISION": 1.4,
  LANCEUR: 1.4,
  "CANON À RAIL": 1.5,
  ARBALÈTE: 1.5,
  "CANON TESLA": 1.6,
  "LANCE-ROQUETTES": 1.7,
}
/** One factor per rarity, from common to legendary. */
const RARITY_FACTORS = [1, 1.4, 2, 2.8, 4]
/**
 * A common weapon of factor 1 in the first ten waves, what each later ten adds
 * to it, and where that stops: late waves must not empty a wallet.
 */
const BASE_PRICE = 200
const WAVES_PER_RISE = 10
const RISE = 0.1
const MAX_WAVE_FACTOR = 2
/** Share of the price of the better weapon that an upgrade costs. */
const UPGRADE_SHARE = 0.4
/** Share of the price of the weapon that one level of a tune costs. */
const TUNE_SHARES: Readonly<Record<TuneStat, number>> = { damage: 0.75, accuracy: 0.5, magazine: 0.75, rate: 0.75, reload: 0.5, crit: 0.75, pierce: 0.75 }
/**
 * A second chance: cheap at the first waves, out of reach late in a run. A
 * life at wave 499 is worth a console, and the curve says so.
 */
const SECOND_CHANCE_BASE = 100
const SECOND_CHANCE_PER_WAVE = 5
const SECOND_CHANCE_EXPONENT = 1.3

const waveFactor = (wave: number) => Math.min(MAX_WAVE_FACTOR, 1 + RISE * Math.floor(Math.max(0, wave - 1) / WAVES_PER_RISE))

const round = (price: number) => Math.round(price / 10) * 10

export const weaponPrice = ({ id, rarity }: PricedWeapon, wave: number) => {
  const type = Object.values(WEAPONS).find((weapon) => weapon.id === id)?.type
  return round(BASE_PRICE * waveFactor(wave) * (TYPE_FACTORS[type ?? ""] ?? 1) * RARITY_FACTORS[rarity])
}

/** Price of raising a weapon by one rarity. */
export const upgradePrice = ({ id, rarity }: PricedWeapon, wave: number) => {
  return round(weaponPrice({ id, rarity: rarity + 1 }, wave) * UPGRADE_SHARE)
}

/**
 * ROY won for a wave cleared: 100 for the first ten, then a gentle rise to
 * 350 at the last wave. The loot of the kills shrinks as the waves grow (the
 * server draws it), so a late wave pays about twice an early one, not four.
 */
const REWARD_FIRST = 100
const REWARD_CEILING = 350
const REWARD_RISE_WAVES = 490

export const waveReward = (wave: number) => {
  if (wave <= 10) return REWARD_FIRST + Math.max(0, wave - 1)

  return Math.round(REWARD_FIRST + 9 + (REWARD_CEILING - REWARD_FIRST - 9) * ((wave - 10) / REWARD_RISE_WAVES) ** 0.8)
}

/** Price of one more level of a characteristic of a weapon. */
export const tunePrice = (stat: TuneStat, weapon: PricedWeapon, wave: number) => {
  return round(weaponPrice(weapon, wave) * TUNE_SHARES[stat])
}

/** Price of another choice of weapons at the armoury. */
export const rerollPrice = (wave: number) => round(100 * waveFactor(wave))

export const supplyPrice = (kind: SupplyKind, wave: number) => round(SUPPLIES[kind].price * waveFactor(wave))

/** Price of one more second chance during a run. */
export const secondChancePrice = (wave: number) => round(SECOND_CHANCE_BASE + SECOND_CHANCE_PER_WAVE * Math.max(1, wave) ** SECOND_CHANCE_EXPONENT)

/** Price of `item`, or `null` when it cannot be bought as described. */
export const purchasePrice = (item: string, wave: number, weapon?: PricedWeapon) => {
  if (Object.hasOwn(SUPPLIES, item)) {
    return supplyPrice(item as SupplyKind, wave)
  }
  if (item === "reroll") return rerollPrice(wave)
  if (item === "second-chance") return secondChancePrice(wave)

  const stat = item.startsWith("tune-") ? item.slice("tune-".length) : ""
  const tune = Object.hasOwn(TUNES, stat) ? (stat as TuneStat) : null

  if (!tune && item !== "armory" && item !== "forge") return null

  const raises = item === "forge"
  const known = Object.values(WEAPONS).some(({ id }) => id === weapon?.id)
  // There is nothing above the last rarity.
  const last = RARITIES.length - (raises ? 2 : 1)
  const rarity = weapon?.rarity

  if (!known || !Number.isInteger(rarity) || rarity! < 0 || rarity! > last) {
    return null
  }
  if (tune) return tunePrice(tune, weapon!, wave)

  return raises ? upgradePrice(weapon!, wave) : weaponPrice(weapon!, wave)
}
