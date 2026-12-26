import { blow, type ZombieSpec } from './zombie-spec.ts'

export const CAVE_ZOMBIE: ZombieSpec = {
  label: 'Zombie cavernicole',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  height: 1.99,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Sorti des grottes, armé de pure force.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_cave_smash: ['Écrasement', 'Frappe le sol : l’onde vous soulève.'],
      attack_boulder_throw: [
        'Lancer de rocher',
        'Un projectile, à quelques pas.',
      ],
      attack_cave_charge: ['Charge primitive', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 2.16,
  attacks: [
    blow('attack_cave_smash', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_boulder_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_cave_charge', 2, 1.25, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_caveman'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
