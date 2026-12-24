import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import type { MonsterDefinition } from './monsters.ts'

export interface MegaBossDefinition extends MonsterDefinition {
  boss: {
    /** Kind of the monsters it calls. */
    minion: string
    /** Hex colour of the electric aura. */
    aura: number
  }
}

export const MEGA_BOSS_TUNING = deepFreeze({
  every: 10,
  /** Size of the escort, as a share of a normal wave. */
  escortShare: 0.6,
  /** One entry per third of the health bar, from full to empty. */
  stages: [
    { damageTaken: 1, speed: 1, damage: 1, summonCooldown: 14, summonCount: 2 },
    {
      damageTaken: 0.65,
      speed: 1.15,
      damage: 1.2,
      summonCooldown: 10,
      summonCount: 4,
    },
    {
      damageTaken: 0.45,
      speed: 1.3,
      damage: 1.45,
      summonCooldown: 8,
      summonCount: 6,
    },
  ],
  /** Invulnerability while the boss changes stage, in seconds. */
  guardTime: 2,
  firstSummonDelay: 6,
  /** Monsters of one boss alive at once. */
  maxMinions: 12,
  /** Status effects never slow a boss below this. */
  minMovementScale: 0.5,
  /** Extra health each time the list of bosses starts over. */
  hpPerCycle: 0.5,
})

const MELEE = [
  'chase',
  'melee-attack',
  'summon',
  'separation',
  'avoid-obstacles',
]
const RANGED = [
  'keep-range',
  'ranged-attack',
  'summon',
  'separation',
  'avoid-obstacles',
]
const FLYING = [
  'keep-range',
  'ranged-attack',
  'summon',
  'hover',
  'separation',
  'avoid-obstacles',
]

interface Sheet {
  label: string
  minion: string
  aura: number
  col: number
  height: number
  radius: number
  speed: number
  range?: number
  flying?: boolean
}

/** The n-th boss (from 0): health, damage and score grow with its rank. */
function megaBoss(rank: number, sheet: Sheet): MegaBossDefinition {
  const { label, minion, aura, col, height, radius, speed, range, flying } =
    sheet
  return {
    label,
    hp: 1800 + rank * 350,
    speed,
    dmg: 22 + rank * 2,
    radius,
    height,
    score: 2000 + rank * 500,
    col,
    col2: col,
    eye: aura,
    heavy: true,
    flying,
    ...(range && { ranged: true, range, fireCd: 1.8, projSpd: 18 }),
    behaviours: flying ? FLYING : range ? RANGED : MELEE,
    boss: { minion, aura },
  }
}

/**
 * Bosses of waves 10, 20 … 100, in order, then again from the first one. They
 * are not part of the monster catalogue.
 */
export const MEGA_BOSSES: Readonly<Record<string, MegaBossDefinition>> =
  deepFreeze(
    Object.fromEntries(
      (
        [
          [
            'gravedigger',
            {
              label: 'Le Fossoyeur',
              minion: 'shambler',
              aura: 0x8dff6a,
              col: 0x3d4a35,
              height: 3.4,
              radius: 1,
              speed: 2.6,
            },
          ],
          [
            'voltaic-butcher',
            {
              label: 'Le Boucher voltaïque',
              minion: 'runner',
              aura: 0x6ae8ff,
              col: 0x8a2f2f,
              height: 3.6,
              radius: 1.1,
              speed: 3,
            },
          ],
          [
            'brood-mother',
            {
              label: 'La Mère couveuse',
              minion: 'crawler',
              aura: 0xd6ff3c,
              col: 0x6a3a6a,
              height: 3.2,
              radius: 1.3,
              speed: 2.4,
              range: 16,
            },
          ],
          [
            'storm-colossus',
            {
              label: 'Le Colosse d’orage',
              minion: 'brute',
              aura: 0xfff06a,
              col: 0x3a4466,
              height: 4.2,
              radius: 1.4,
              speed: 2.5,
            },
          ],
          [
            'plague-doctor',
            {
              label: 'Le Docteur Peste',
              minion: 'bloated-one',
              aura: 0x5bffb0,
              col: 0x1e2b26,
              height: 3.6,
              radius: 0.9,
              speed: 3,
              range: 18,
            },
          ],
          [
            'iron-warden',
            {
              label: 'Le Geôlier d’acier',
              minion: 'sprinter',
              aura: 0xbfd4ff,
              col: 0x5f666f,
              height: 3.8,
              radius: 1.2,
              speed: 3.1,
            },
          ],
          [
            'ash-queen',
            {
              label: 'La Reine des cendres',
              minion: 'spitter',
              aura: 0xff7a2a,
              col: 0x2e2226,
              height: 3.7,
              radius: 1,
              speed: 3.2,
              range: 18,
            },
          ],
          [
            'frost-titan',
            {
              label: 'Le Titan de givre',
              minion: 'soldier-husk',
              aura: 0xaaf6ff,
              col: 0x6fa8c9,
              height: 4.4,
              radius: 1.5,
              speed: 2.6,
            },
          ],
          [
            'sky-reaper',
            {
              label: 'Le Faucheur céleste',
              minion: 'drone',
              aura: 0xff4ad8,
              col: 0x241a3a,
              height: 3,
              radius: 1.2,
              speed: 3.4,
              range: 20,
              flying: true,
            },
          ],
          [
            'void-overlord',
            {
              label: 'Le Seigneur du néant',
              minion: 'firefighter',
              aura: 0xb05aff,
              col: 0x0f0a1c,
              height: 4.8,
              radius: 1.5,
              speed: 3,
            },
          ],
        ] as [string, Sheet][]
      ).map(([id, sheet], rank) => [id, megaBoss(rank, sheet)]),
    ),
  )
