import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export interface ModDefinition {
  /** Stable identifier. */
  id: string
  /** Display name (French). */
  name: string
  /** Display description (French). */
  desc: string
  /** CSS colour used by the mod picker. */
  col: string
}

/**
 * Mods offered between two waves. Their effects are in `weapons/weapon-modifiers.ts`
 * and in the systems that apply them.
 */
export const MODS: readonly ModDefinition[] = deepFreeze([
  { id: 'fastreload', name: 'RECHARGE ÉCLAIR', desc: 'Rechargement 35% plus rapide sur toutes les armes', col: '#8fe4ff' },
  { id: 'rapidfire', name: 'GÂCHETTE LÉGÈRE', desc: 'Cadence de tir +18%', col: '#ffe066' },
  { id: 'bigmag', name: 'CHARGEURS XL', desc: '+40% de munitions max et chargeurs remplis', col: '#ffd447' },
  { id: 'shieldplus', name: 'NOYAU DE BOUCLIER', desc: 'Bouclier : +2s de durée et -30% de recharge', col: '#7df9ff' },
  { id: 'dashplus', name: 'PROPULSEUR', desc: 'Boost : recharge deux fois plus vite', col: '#ff8a5a' },
  { id: 'vampire', name: 'VAMPIRISME', desc: '+8 PV par élimination', col: '#ff5fa2' },
  { id: 'explosive', name: 'BALLES EXPLOSIVES', desc: 'Chaque balle explose autour de la cible touchée', col: '#ffb347' },
  { id: 'hardened', name: 'ARMURE RÉACTIVE', desc: '-25% de dégâts subis', col: '#9aa3b8' },
  { id: 'hawk', name: 'ŒIL DE FAUCON', desc: '+15% de dégâts et dispersion réduite', col: '#5bf08a' },
  { id: 'scavenger', name: 'RÉCUPÉRATEUR', desc: '+50% de munitions dans les caisses et les coffres', col: '#b48cff' },
  { id: 'siphon', name: 'SIPHON', desc: '+50% de soins sur les trousses et les pommes', col: '#5bf08a' },
  { id: 'lucky', name: 'CHANCEUX', desc: '+25% de butin de qualité dans les coffres', col: '#ffd447' },
])
