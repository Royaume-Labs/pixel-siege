/*
 * The weapon skins of the shop: what exists, its rarity and its price. Shared
 * with the server, which alone decides what a player pays, owns and wears.
 * The base look of every weapon is its common skin, owned by everyone.
 */
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import { KINGDOM_ARMS } from './kingdom-arms.ts'
import { TYPE_FACTORS } from './pricing.ts'
import { WEAPONS } from './weapons.ts'

export type SkinRarity = 'common' | 'rare' | 'epic' | 'legendary'

export const SKIN_RARITIES: Readonly<
  Record<SkinRarity, { name: string; color: string; price: number }>
> = deepFreeze({
  common: { name: 'Commune', color: '#9aa0a8', price: 0 },
  rare: { name: 'Rare', color: '#3f8cff', price: 1000 },
  epic: { name: 'Épique', color: '#a65cff', price: 2500 },
  legendary: { name: 'Légendaire', color: '#f2b632', price: 6000 },
})

export interface SkinDefinition {
  id: string
  name: string
  rarity: SkinRarity
  /** Bought once for every weapon; otherwise made for one weapon only. */
  universal?: boolean
  /** Hand-made image under `public/`, worn instead of the painted one. */
  texture?: string
}

/** Skin worn on each weapon, by weapon id; the common one is left out. */
export type SkinLoadout = Readonly<Record<string, string>>

export const COMMON_SKIN = 'base'
/** Stands for every weapon, in what is owned and where a skin is put on. */
export const ALL_WEAPONS = '*'
/** A skin for every weapon costs this many times the price for one. */
const UNIVERSAL_FACTOR = 3

/** One name per legendary: no two weapons share theirs. */
const LEGENDS: Readonly<Record<string, string>> = {
  rifle: 'Lion couronné',
  'heavy-assault-rifle': 'Soleil impérial',
  'tactical-carbine': 'Griffon d’or',
  'burst-rifle': 'Trois sceptres',
  smg: 'Vipère royale',
  'suppressed-machine-gun': 'Ombre dorée',
  'high-capacity-machine-gun': 'Ruche d’ambre',
  vector: 'Comète',
  shotgun: 'Vieux roi',
  'semi-automatic-shotgun': 'Dragon de cour',
  mossberg500: 'Sanglier d’or',
  'automatic-shotgun': 'Tonnerre sacré',
  sniper: 'Œil du monarque',
  'anti-materiel-rifle': 'Briseur de trônes',
  'semi-automatic-sniper-rifle': 'Aigle doré',
  'heavy-sniper-rifle': 'Jugement',
  m249: 'Légion',
  'belt-fed-machine-gun': 'Forteresse',
  'heavy-machine-gun': 'Ours couronné',
  'high-rate-machine-gun': 'Orage d’or',
  pistol: 'Sceau du roi',
  'magnum-revolver': 'Main du roi',
  'semi-automatic-pistol': 'Héraut',
  'compact-pistol': 'Dague d’or',
  rocket: 'Phénix',
  'explosive-grenade-launcher': 'Volcan sacré',
  railgun: 'Flèche céleste',
  tesla: 'Foudre royale',
  axe: 'Croc du roi',
  machette: 'Lame du désert doré',
  katana: 'Dynastie',
  hache: 'Bourreau royal',
}

/** Skins of a weapon in play, commonest first; empty for any other id. */
export function skinsOf(weapon: string): readonly SkinDefinition[] {
  if (!Object.hasOwn(KINGDOM_ARMS, weapon)) return []
  return [
    { id: COMMON_SKIN, name: 'Standard', rarity: 'common' },
    { id: 'camo', name: 'Camouflage', rarity: 'rare', universal: true },
    { id: 'neon', name: 'Néon violet', rarity: 'epic', universal: true },
    { id: 'royal', name: LEGENDS[weapon] ?? 'Or royal', rarity: 'legendary' },
  ]
}

export const skinOf = (weapon: string, id: string) =>
  skinsOf(weapon).find((skin) => skin.id === id)

/** How the ownership of a skin is written down. */
export const skinKey = (weapon: string, id: string) =>
  `${skinOf(weapon, id)?.universal ? ALL_WEAPONS : weapon}:${id}`

/**
 * Price in ROY, or `null` when this skin is not for sale. A skin of one weapon
 * costs more on a stronger type of weapon.
 */
export function skinPrice(weapon: string, id: string): number | null {
  const skin = skinOf(weapon, id)
  if (!skin || skin.rarity === 'common') return null
  const { price } = SKIN_RARITIES[skin.rarity]
  if (skin.universal) return price * UNIVERSAL_FACTOR
  const type =
    KINGDOM_ARMS[weapon]!.type ??
    Object.values(WEAPONS).find((entry) => entry.id === weapon)!.type
  return Math.round((price * (TYPE_FACTORS[type] ?? 1)) / 50) * 50
}
