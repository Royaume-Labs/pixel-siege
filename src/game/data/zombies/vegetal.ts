import { blow, type ZombieSpec } from './zombie-spec.ts'

export const VEGETAL_ZOMBIE: ZombieSpec = {
  label: 'Zombie végétal',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 2.06,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'La forêt l’a repris : ses bras sont des lianes.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_creeper_lash: [
        'Fouet de liane',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_overgrowth: [
        'Poussée sauvage',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_seed_bomb: ['Bombe de graines', 'Un projectile, à quelques pas.'],
    },
  },
  modelHeight: 2.24,
  attacks: [
    blow('attack_creeper_lash', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_overgrowth', 3, 1.5, { reach: 3 }),
    blow('attack_seed_bomb', 2.1, 1.16, { reach: 3, push: 0.6 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_plant'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
