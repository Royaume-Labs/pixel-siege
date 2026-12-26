/*
 * What a purchase costs. Shared with the server, which decides the ROY price:
 * the game only says what is bought, and at which wave. The orders of the
 * legacy maps sell before a mega boss, the stations of the kingdom after any
 * wave. Everything rises with the wave; what goes on a weapon also rises with
 * its rarity.
 */
import { SUPPLIES, TUNES, type SupplyKind, type TuneStat } from './stations.ts'
import { ORDERS } from './vending.ts'
import { RARITIES } from './rarities.ts'
import { WEAPONS } from './weapons.ts'

/** What the price of a weapon or of its upgrade depends on. */
export interface PricedWeapon {
  id: string
  /** Index in `RARITIES`: of the weapon sold, or before the upgrade. */
  rarity: number
}

/** Price factor of each type of weapon, 1 for a type left out. */
export const TYPE_FACTORS: Readonly<Record<string, number>> = {
  'CORPS À CORPS': 0.5,
  MÊLÉE: 0.6,
  PISTOLET: 0.6,
  REVOLVER: 0.7,
  'ARME DE JET': 0.7,
  'DOUBLE PISTOLETS': 0.8,
  MITRAILLETTE: 0.8,
  'ARME INSOLITE': 0.8,
  'FUSIL À POMPE': 0.9,
  MITRAILLEUSE: 1.2,
  'LANCE-FLAMMES': 1.3,
  'FUSIL DE PRÉCISION': 1.4,
  'MITRAILLEUSE LOURDE': 1.4,
  LANCEUR: 1.4,
  'CANON À RAIL': 1.5,
  ARBALÈTE: 1.5,
  'CANON TESLA': 1.6,
  'LANCE-ROQUETTES': 1.7,
}
/** One factor per rarity, from common to legendary. */
const RARITY_FACTORS = [1, 1.4, 2, 2.8, 4]
/**
 * A common weapon of factor 1 before the first boss, what each later boss adds
 * to it, and where that stops: late waves must not empty a wallet.
 */
const BASE_PRICE = 200
const BOSS_RISE = 0.1
const MAX_WAVE_FACTOR = 2
/** Share of the price of the better weapon that an upgrade costs. */
const UPGRADE_SHARE = 0.6
/** Share of the price of the weapon that one level of a tune costs. */
const TUNE_SHARES: Readonly<Record<TuneStat, number>> = {
  damage: 1.5,
  accuracy: 1,
  magazine: 1.5,
  rate: 1.5,
  reload: 1,
}

/** Whether weapons and upgrades are on sale: the wave before a mega boss. */
export const isOrderWave = (wave: number) =>
  wave % ORDERS.every === ORDERS.every - 1

const waveFactor = (wave: number) =>
  Math.min(
    MAX_WAVE_FACTOR,
    1 + BOSS_RISE * Math.floor(Math.max(0, wave - 1) / ORDERS.every),
  )

const round = (price: number) => Math.round(price / 10) * 10

export function weaponPrice({ id, rarity }: PricedWeapon, wave: number) {
  const type = Object.values(WEAPONS).find((weapon) => weapon.id === id)?.type
  return round(
    BASE_PRICE *
      waveFactor(wave) *
      (TYPE_FACTORS[type ?? ''] ?? 1) *
      RARITY_FACTORS[rarity],
  )
}

/** Price of raising a weapon by one rarity. */
export function upgradePrice({ id, rarity }: PricedWeapon, wave: number) {
  return round(weaponPrice({ id, rarity: rarity + 1 }, wave) * UPGRADE_SHARE)
}

/**
 * ROY won for a wave cleared: 100 for the first, one more for each later one,
 * up to 500.
 */
export const waveReward = (wave: number) =>
  Math.min(500, 100 + Math.max(0, wave - 1))

/** Price of one more level of a characteristic of a weapon. */
export function tunePrice(stat: TuneStat, weapon: PricedWeapon, wave: number) {
  return round(weaponPrice(weapon, wave) * TUNE_SHARES[stat])
}

/** Price of another choice of weapons at the armoury. */
export const rerollPrice = (wave: number) => round(100 * waveFactor(wave))

export const supplyPrice = (kind: SupplyKind, wave: number) =>
  round(SUPPLIES[kind].price * waveFactor(wave))

/** Price of `item`, or `null` when it cannot be bought as described. */
export function purchasePrice(
  item: string,
  wave: number,
  weapon?: PricedWeapon,
) {
  if (Object.hasOwn(SUPPLIES, item)) {
    return supplyPrice(item as SupplyKind, wave)
  }
  if (item === 'reroll') return rerollPrice(wave)
  const stat = item.startsWith('tune-') ? item.slice('tune-'.length) : ''
  const tune = Object.hasOwn(TUNES, stat) ? (stat as TuneStat) : null
  // The stations sell after any wave, the orders before a mega boss only.
  const ordered = item === 'weapon' || item === 'upgrade'
  if (!tune && !ordered && item !== 'armory' && item !== 'forge') return null
  if (ordered && !isOrderWave(wave)) return null
  const raises = item === 'upgrade' || item === 'forge'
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
