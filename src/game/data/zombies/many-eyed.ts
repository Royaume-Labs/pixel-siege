import { blow, type ZombieSpec } from './zombie-spec.ts'

export const MANY_EYED_ZOMBIE: ZombieSpec = {
  label: 'Zombie multi-œil',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  height: 2.01,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Trop d’yeux, et aucun ne vous lâche.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_eye_flash: ['Éclat des yeux', 'Une explosion tout autour de lui.'],
      attack_eye_beam: ['Rayon oculaire', 'Un projectile, à quelques pas.'],
      attack_many_claws: ['Griffes multiples', 'Une série de coups rapides.'],
    },
  },
  modelHeight: 2.18,
  attacks: [
    blow('attack_eye_flash', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_eye_beam', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_many_claws', 1.8, 0.34, { damage: 1.1 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_multi_eye'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
