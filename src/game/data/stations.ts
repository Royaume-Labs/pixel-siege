/*
 * The three stations of the kingdom. They only stand during the break after a
 * wave, near each player, and sell for ROY.
 */
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type StationKind = 'supply' | 'workbench' | 'armory'

export type SupplyKind = 'ammo' | 'medkit' | 'grenade'

export type TuneStat = 'damage' | 'accuracy' | 'magazine' | 'rate' | 'reload'

/** Footprint in metres of each model, front towards -Z. */
export const STATIONS: Readonly<
  Record<StationKind, { width: number; depth: number; height: number }>
> = deepFreeze({
  supply: { width: 3.43, depth: 1.54, height: 3.25 },
  workbench: { width: 4.31, depth: 1.25, height: 3.58 },
  armory: { width: 3.92, depth: 1.17, height: 3.58 },
})

/** Model units to metres. */
export const STATION_SCALE = 16 / 18

export const STATION = deepFreeze({
  /** Metres from the player to a station, the first tried first. */
  distances: [8, 11, 6, 14],
  /** Metres from the middle of a station at which it can be used. */
  reach: 3,
  /** Weapons on sale at once. */
  offers: 3,
})

export const SUPPLIES: Readonly<
  Record<
    SupplyKind,
    { name: string; detail: string; price: number; carried?: number }
  >
> = deepFreeze({
  ammo: {
    name: 'MUNITIONS',
    detail: 'Recharge les réserves de l’arme en main.',
    price: 250,
  },
  medkit: {
    name: 'SOINS',
    detail: 'Un kit qui rend 50 % de vos PV.',
    price: 500,
    carried: 2,
  },
  grenade: {
    name: 'GRENADES',
    detail: 'Ajoute une grenade à votre inventaire.',
    price: 350,
    carried: 4,
  },
})

/** Share of the maximum health a medkit gives back. */
export const MEDKIT_HEAL = 0.5

/** Levels a weapon can gain on each of its characteristics. */
export const TUNE_LEVELS = 5

/** What each level of the workbench adds, as a share of the base value. */
export const TUNES: Readonly<
  Record<TuneStat, { name: string; step: number; price: number }>
> = deepFreeze({
  damage: { name: 'DÉGÂTS', step: 0.12, price: 2500 },
  accuracy: { name: 'PRÉCISION', step: 0.08, price: 2000 },
  magazine: { name: 'CHARGEUR', step: 0.17, price: 3000 },
  rate: { name: 'CADENCE DE TIR', step: 0.07, price: 2500 },
  reload: { name: 'RECHARGEMENT', step: 0.08, price: 2000 },
})

export type Tunes = Partial<Record<TuneStat, number>>

/** Factor of a characteristic: above 1 when more is better, else under it. */
export function tuneFactor(tunes: Tunes | undefined, stat: TuneStat) {
  const gain = (tunes?.[stat] ?? 0) * TUNES[stat].step
  return stat === 'damage' || stat === 'magazine' ? 1 + gain : 1 - gain
}
