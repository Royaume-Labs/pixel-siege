import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type ModRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface ModDefinition {
  /** Stable identifier. */
  id: string
  /** Display name (French). */
  name: string
  /** Display description (French), that of the first level. */
  desc: string
  /** CSS colour used by the mod picker. */
  col: string
  rarity: ModRarity
  /** Levels the mod reaches: each one taken again makes it stronger. */
  levels: number
}

/**
 * How often a rarity comes up between two waves: its weight at the first
 * wave and at the last one, the waves between lining them up.
 */
export const MOD_RARITIES: Readonly<
  Record<
    ModRarity,
    {
      name: string
      css: string
      weight: [number, number]
      levels: number
    }
  >
> = deepFreeze({
  common: {
    name: 'COMMUN',
    css: '#cfc7e6',
    weight: [62, 28],
    levels: 3,
  },
  rare: {
    name: 'RARE',
    css: '#5aa9ff',
    weight: [30, 40],
    levels: 4,
  },
  epic: {
    name: 'ÉPIQUE',
    css: '#c07dff',
    weight: [7, 24],
    levels: 5,
  },
  legendary: {
    name: 'LÉGENDAIRE',
    css: '#ffb347',
    weight: [1, 12],
    levels: 5,
  },
})

/** A mod already owned weighs this times more: improving it is a real choice. */
export const MOD_UPGRADE_WEIGHT = 1.6

/**
 * Mods offered between two waves. Their effects are in `weapons/weapon-modifiers.ts`
 * and in the systems that apply them.
 */
export const MODS: readonly ModDefinition[] = deepFreeze([
  { id: 'fastreload', name: 'RECHARGE ÉCLAIR', desc: 'Rechargement 35% plus rapide sur toutes les armes', col: '#8fe4ff', rarity: 'common', levels: 3 },
  { id: 'rapidfire', name: 'GÂCHETTE LÉGÈRE', desc: 'Cadence de tir +18%', col: '#ffe066', rarity: 'common', levels: 3 },
  { id: 'bigmag', name: 'CHARGEURS XL', desc: '+40% de munitions max et chargeurs remplis', col: '#ffd447', rarity: 'common', levels: 3 },
  { id: 'scavenger', name: 'RÉCUPÉRATEUR', desc: '+50% de munitions dans les caisses et les coffres', col: '#b48cff', rarity: 'common', levels: 3 },
  { id: 'siphon', name: 'SIPHON', desc: '+50% de soins sur les trousses et les pommes', col: '#5bf08a', rarity: 'common', levels: 3 },
  { id: 'steady', name: 'PIED FERME', desc: 'Recul des armes -25%', col: '#9aa3b8', rarity: 'common', levels: 3 },
  { id: 'hawk', name: 'ŒIL DE FAUCON', desc: '+15% de dégâts et dispersion réduite', col: '#5bf08a', rarity: 'rare', levels: 4 },
  { id: 'shieldplus', name: 'NOYAU DE BOUCLIER', desc: 'Bouclier : -30% de recharge', col: '#7df9ff', rarity: 'rare', levels: 4 },
  { id: 'dashplus', name: 'PROPULSEUR', desc: 'Boost : recharge deux fois plus vite', col: '#ff8a5a', rarity: 'rare', levels: 4 },
  { id: 'vampire', name: 'VAMPIRISME', desc: '+8 PV par élimination', col: '#ff5fa2', rarity: 'rare', levels: 4 },
  { id: 'lucky', name: 'CHANCEUX', desc: '+25% de butin de qualité dans les coffres', col: '#ffd447', rarity: 'rare', levels: 4 },
  { id: 'regen', name: 'RÉGÉNÉRATION', desc: 'Rend 1 PV par seconde', col: '#5bf08a', rarity: 'rare', levels: 5 },
  { id: 'laststand', name: 'DERNIER SOUFFLE', desc: '2 s d’immunité en plus à chaque second souffle', col: '#ff5fa2', rarity: 'rare', levels: 3 },
  { id: 'hardened', name: 'ARMURE RÉACTIVE', desc: '-25% de dégâts subis', col: '#9aa3b8', rarity: 'epic', levels: 5 },
  { id: 'piercing', name: 'BALLES PERÇANTES', desc: 'Les balles traversent un zombie de plus', col: '#8fe4ff', rarity: 'epic', levels: 3 },
  { id: 'explosive', name: 'BALLES EXPLOSIVES', desc: 'Chaque balle explose autour de ce qu’elle touche', col: '#ffb347', rarity: 'legendary', levels: 5 },
  { id: 'overdrive', name: 'SURCHARGE', desc: '+10% de dégâts et +10% de cadence sur toutes les armes', col: '#ffb347', rarity: 'legendary', levels: 5 },
])

export const modOf = (id: string) => MODS.find((mod) => mod.id === id)

/** Weight of a rarity between two waves, following the wave. */
export function modRarityWeight(rarity: ModRarity, wave: number): number {
  const [first, last] = MOD_RARITIES[rarity].weight
  const reach = Math.min(1, Math.max(0, (wave - 1) / 199))

  return first + (last - first) * reach
}
