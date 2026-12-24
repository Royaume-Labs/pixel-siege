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
    { damageTaken: 1, speed: 1, damage: 1, summonCooldown: 12, summonCount: 5 },
    {
      damageTaken: 0.65,
      speed: 1.15,
      damage: 1.2,
      summonCooldown: 9,
      summonCount: 8,
    },
    {
      damageTaken: 0.45,
      speed: 1.3,
      damage: 1.45,
      summonCooldown: 7,
      summonCount: 12,
    },
  ],
  /** Invulnerability while the boss changes stage, in seconds. */
  guardTime: 2,
  firstSummonDelay: 6,
  /** Monsters of one boss alive at once. */
  maxMinions: 24,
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
  /** Name of its young. */
  spawn: string
  aura: number
  col: number
  height: number
  radius: number
  speed: number
  range?: number
  flying?: boolean
}

/** The n-th boss (from 0): health, damage and score grow with its rank. */
function megaBoss(id: string, rank: number, sheet: Sheet): MegaBossDefinition {
  const { label, aura, col, height, radius, speed, range, flying } = sheet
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
    boss: { minion: minionOf(id), aura },
  }
}

const minionOf = (boss: string) => `${boss}-spawn`

/** A small copy of its boss: same colours, same eyes. Fliers shoot. */
function minion(rank: number, sheet: Sheet): MonsterDefinition {
  const { spawn, aura, col, height, radius, flying } = sheet
  return {
    label: spawn,
    hp: 30 + rank * 6,
    speed: 4.2,
    dmg: 5 + rank,
    radius: radius * 0.3,
    height: height * 0.3,
    score: 30,
    col,
    col2: col,
    eye: aura,
    flying,
    ...(flying && { ranged: true, range: 14, fireCd: 2.2, projSpd: 18 }),
    behaviours: flying
      ? FLYING.filter((id) => id !== 'summon')
      : MELEE.filter((id) => id !== 'summon'),
  }
}

const SHEETS = [
  [
    'gravedigger',
    {
      label: 'Le Fossoyeur',
      spawn: 'Petit fossoyeur',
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
      spawn: 'Petit boucher',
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
      spawn: 'Larve couveuse',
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
      spawn: 'Petit colosse',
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
      spawn: 'Petit docteur',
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
      spawn: 'Petit geôlier',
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
      spawn: 'Fille des cendres',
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
      spawn: 'Éclat de givre',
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
      spawn: 'Petit faucheur',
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
      spawn: 'Rejeton du néant',
      aura: 0xb05aff,
      col: 0x0f0a1c,
      height: 4.8,
      radius: 1.5,
      speed: 3,
    },
  ],
] as [string, Sheet][]

/**
 * Bosses of waves 10, 20 … 100, in order, then again from the first one. They
 * are not part of the monster catalogue.
 */
export const MEGA_BOSSES: Readonly<Record<string, MegaBossDefinition>> =
  deepFreeze(
    Object.fromEntries(
      SHEETS.map(([id, sheet], rank) => [id, megaBoss(id, rank, sheet)]),
    ),
  )

/** The young each boss calls, keyed by kind. */
export const MEGA_BOSS_MINIONS: Readonly<Record<string, MonsterDefinition>> =
  deepFreeze(
    Object.fromEntries(
      SHEETS.map(([id, sheet], rank) => [minionOf(id), minion(rank, sheet)]),
    ),
  )
