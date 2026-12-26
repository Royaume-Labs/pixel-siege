import { blow, type ZombieSpec } from './zombie-spec.ts'

export const BLOOMING_ZOMBIE: ZombieSpec = {
  label: 'Zombie fleuri',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 2.07,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Des fleurs éclosent sur sa peau morte.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_pollen_burst: [
        'Explosion de pollen',
        'Une explosion tout autour de lui.',
      ],
      attack_petal_bomb: ['Bombe de pétales', 'Un projectile, à quelques pas.'],
      attack_stem_lash: [
        'Fouet de tige',
        'Frappe plus loin qu’on ne le croit.',
      ],
    },
  },
  modelHeight: 2.25,
  attacks: [
    blow('attack_pollen_burst', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_petal_bomb', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_stem_lash', 1.9, 0.95, { reach: 2.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_floral'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
