import { blow, type ZombieSpec } from './zombie-spec.ts'

export const INSECTOID_ZOMBIE: ZombieSpec = {
  label: 'Zombie insectoïde',
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  height: 2.29,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Des faux de mante à la place des mains.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_scythe_flurry: ['Rafale de faux', 'Une série de coups rapides.'],
      attack_mantis_leap: ['Bond de mante', 'Il se jette sur vous.'],
      attack_acid_spit: [
        'Crachat d’acide',
        'Un jet continu à courte distance.',
      ],
    },
  },
  modelHeight: 2.49,
  attacks: [
    blow('attack_scythe_flurry', 1.8, 0.34, { damage: 1.1 }),
    blow('attack_mantis_leap', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
    blow('attack_acid_spit', 2.3, 0.82, { reach: 2, damage: 1.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_insectoid'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
