import { blow, type ZombieSpec } from './zombie-spec.ts'

export const HIVE_ZOMBIE: ZombieSpec = {
  label: 'Zombie ruche',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 1.89,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Son torse est une ruche.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_hive_release: [
        'Libération de la ruche',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_honeycomb_throw: [
        'Lancer de rayon',
        'Un projectile, à quelques pas.',
      ],
      attack_hive_claws: ['Griffes piquantes', 'Une série de coups rapides.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_hive_release', 3, 1.5, { reach: 3 }),
    blow('attack_honeycomb_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_hive_claws', 1.8, 0.34, { damage: 1.1 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_hive'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
