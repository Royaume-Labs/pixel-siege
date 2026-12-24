import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import type { EnemyDefinition } from './enemies.ts'

const MELEE = ['chase', 'melee-attack', 'separation', 'avoid-obstacles']
const RANGED = ['keep-range', 'ranged-attack', 'separation', 'avoid-obstacles']

export interface MonsterDefinition extends EnemyDefinition {
  /** Behaviour ids, in execution order. */
  behaviours: string[]
}

type Stats = Omit<EnemyDefinition, 'label'>

function monster(label: string, stats: Stats): MonsterDefinition {
  return { label, behaviours: stats.ranged ? RANGED : MELEE, ...stats }
}

/**
 * Infected civilians and uniforms, rows 6 to 9, 11, 13 to 15, 17 and 18 of the monster
 * catalogue (#175). Their special actions are not implemented yet.
 */
export const MONSTERS: Readonly<Record<string, MonsterDefinition>> = deepFreeze(
  {
    shambler: monster('Traînard', {
      hp: 80,
      speed: 2.2,
      dmg: 10,
      radius: 0.46,
      height: 1.8,
      score: 100,
      col: 0xcbb894,
      col2: 0x8d8f8a,
      eye: 0xf2f2d0,
    }),
    'office-worker': monster('Employé de bureau', {
      hp: 70,
      speed: 3.6,
      dmg: 11,
      radius: 0.44,
      height: 1.8,
      score: 110,
      col: 0xe8e8e8,
      col2: 0xb02a2a,
      eye: 0xffe066,
    }),
    sprinter: monster('Coureur infecté', {
      hp: 45,
      speed: 6.2,
      dmg: 8,
      radius: 0.4,
      height: 1.75,
      score: 140,
      col: 0x9be02f,
      col2: 0x2f5fd0,
      eye: 0xff9a3c,
    }),
    crawler: monster('Rampant', {
      hp: 40,
      speed: 2.6,
      dmg: 9,
      radius: 0.45,
      height: 0.6,
      score: 120,
      col: 0xd8d2c0,
      col2: 0x9a8f80,
      eye: 0xff5a5a,
    }),
    farmer: monster('Fermier', {
      hp: 85,
      speed: 3,
      dmg: 14,
      radius: 0.46,
      height: 1.85,
      score: 150,
      col: 0x3b5c99,
      col2: 0xd9b45a,
      eye: 0xffe066,
    }),
    'bloated-one': monster('Boursouflé', {
      hp: 150,
      speed: 2,
      dmg: 12,
      radius: 0.7,
      height: 1.9,
      score: 220,
      col: 0xb7c23a,
      col2: 0x6f7a22,
      eye: 0xf6ff8a,
    }),
    cook: monster('Cuisinier', {
      hp: 160,
      speed: 2.8,
      dmg: 18,
      radius: 0.6,
      height: 1.9,
      score: 230,
      col: 0xf4f0e6,
      col2: 0x9c2b2b,
      eye: 0xff6a3c,
    }),
    'soldier-husk': monster('Soldat infecté', {
      hp: 170,
      speed: 3,
      dmg: 12,
      radius: 0.48,
      height: 1.85,
      score: 210,
      col: 0x55602f,
      col2: 0x8a8f94,
      eye: 0xc8ff6a,
    }),
    firefighter: monster('Pompier', {
      hp: 180,
      speed: 2.9,
      dmg: 20,
      radius: 0.55,
      height: 1.9,
      score: 240,
      col: 0xc7a46a,
      col2: 0xe8c23a,
      eye: 0xff3c3c,
    }),
    'child-clown': monster('Clown de rue', {
      hp: 50,
      speed: 4.8,
      dmg: 8,
      radius: 0.4,
      height: 1.7,
      score: 170,
      col: 0xf2d13c,
      col2: 0xd03a8a,
      eye: 0xff2a2a,
      ranged: true,
      range: 9,
      fireCd: 3,
      projSpd: 12,
    }),
  },
)
