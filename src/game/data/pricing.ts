/*
 * What a purchase costs. Shared with the server, which decides the ROY price:
 * the game only says what is bought, and at which wave.
 */
import { MACHINES, type MachineKind } from './vending.ts'
import { RARITIES } from './rarities.ts'
import { WEAPONS } from './weapons.ts'

/** What the price of a weapon or of its upgrade depends on. */
export interface PricedWeapon {
  id: string
  /** Index in `RARITIES`: of the weapon sold, or before the upgrade. */
  rarity: number
}

/** Price factor of each type of weapon, 1 for a type left out. */
const TYPE_FACTORS: Readonly<Record<string, number>> = {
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
  'CANON TESLA': 1.6,
  'LANCE-ROQUETTES': 1.7,
}
/** One factor per rarity, from common to legendary. */
const RARITY_FACTORS = [1, 1.4, 2, 2.8, 4]
/** Share of the price of the better weapon that an upgrade costs. */
const UPGRADE_SHARE = 0.6

const round = (price: number) => Math.round(price / 10) * 10

export function weaponPrice({ id, rarity }: PricedWeapon, wave: number) {
  const type = Object.values(WEAPONS).find((weapon) => weapon.id === id)?.type
  return round(
    machinePrice('weapon', wave) *
      (TYPE_FACTORS[type ?? ''] ?? 1) *
      RARITY_FACTORS[rarity],
  )
}

/** Price of raising a weapon by one rarity. */
export function upgradePrice({ id, rarity }: PricedWeapon, wave: number) {
  return round(weaponPrice({ id, rarity: rarity + 1 }, wave) * UPGRADE_SHARE)
}

/** Price of `item`, or `null` when it cannot be bought as described. */
export function purchasePrice(
  item: string,
  wave: number,
  weapon?: PricedWeapon,
) {
  if (item === 'ammo' || item === 'shield') return machinePrice(item, wave)
  if (item !== 'weapon' && item !== 'upgrade') return null
  const known = Object.values(WEAPONS).some(({ id }) => id === weapon?.id)
  // There is nothing above the last rarity.
  const last = RARITIES.length - (item === 'upgrade' ? 2 : 1)
  const rarity = weapon?.rarity
  if (!known || !Number.isInteger(rarity) || rarity! < 0 || rarity! > last) {
    return null
  }
  return item === 'weapon'
    ? weaponPrice(weapon!, wave)
    : upgradePrice(weapon!, wave)
}

/** Price of a purchase from a machine of `kind` during `wave`. */
export function machinePrice(kind: MachineKind, wave: number) {
  const { price, perWave } = MACHINES[kind]
  return price + perWave * Math.max(0, wave - 1)
}
