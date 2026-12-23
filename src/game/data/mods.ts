import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * @typedef {object} ModDefinition
 * @property {string} id Stable identifier.
 * @property {string} name Display name (French).
 * @property {string} desc Display description (French).
 * @property {string} col CSS colour used by the mod picker.
 */

/**
 * Mod definitions, in the legacy order. The legacy table carries no numeric
 * configuration: each effect is computed by dedicated helpers (`reloadMul`,
 * `fireRateMul`, `dmgMul`, `spreadMul`, `shieldDur`, `shieldCD`, `dashCD`,
 * `lootMul`) and inline `hasMod()` checks in the gameplay code. Those effect
 * values are not part of the data table and stay in the systems that will own
 * them.
 *
 * @type {readonly ModDefinition[]}
 */
export const MODS: readonly ModDefinition[] = deepFreeze([
  {
    id: 'fastreload',
    name: 'RECHARGE ÉCLAIR',
    desc: 'Rechargement 35% plus rapide sur toutes les armes',
    col: '#8fe4ff',
  },
  {
    id: 'rapidfire',
    name: 'GÂCHETTE LÉGÈRE',
    desc: 'Cadence de tir +18%',
    col: '#ffe066',
  },
  {
    id: 'bigmag',
    name: 'CHARGEURS XL',
    desc: '+40% de munitions max et chargeurs remplis',
    col: '#ffd447',
  },
  {
    id: 'shieldplus',
    name: 'NOYAU DE BOUCLIER',
    desc: 'Bouclier : +2s de durée et -30% de recharge',
    col: '#7df9ff',
  },
  {
    id: 'dashplus',
    name: 'PROPULSEUR',
    desc: 'Boost : recharge deux fois plus vite',
    col: '#ff8a5a',
  },
  {
    id: 'vampire',
    name: 'VAMPIRISME',
    desc: '+8 PV par élimination',
    col: '#ff5fa2',
  },
  {
    id: 'explosive',
    name: 'BALLES EXPLOSIVES',
    desc: 'Chaque balle explose autour de la cible touchée',
    col: '#ffb347',
  },
  {
    id: 'hardened',
    name: 'ARMURE RÉACTIVE',
    desc: '-25% de dégâts subis',
    col: '#9aa3b8',
  },
  {
    id: 'hawk',
    name: 'ŒIL DE FAUCON',
    desc: '+15% de dégâts et dispersion réduite',
    col: '#5bf08a',
  },
  {
    id: 'scavenger',
    name: 'RÉCUPÉRATEUR',
    desc: '+50% de munitions dans les caisses et les coffres',
    col: '#b48cff',
  },
  {
    id: 'siphon',
    name: 'SIPHON',
    desc: '+50% de soins sur les trousses et les pommes',
    col: '#5bf08a',
  },
  {
    id: 'lucky',
    name: 'CHANCEUX',
    desc: '+25% de butin de qualité dans les coffres',
    col: '#ffd447',
  },
])
