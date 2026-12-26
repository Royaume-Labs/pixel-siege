import { blow, type ZombieSpec } from './zombie-spec.ts'

export const CORRUPTED_ZOMBIE: ZombieSpec = {
  label: 'Zombie corrompu',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 1.92,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Le mal du royaume l’a entièrement dévoré.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_void_shard: ['Éclat du néant', 'Un projectile, à quelques pas.'],
      attack_corrupt_surge: [
        'Flux corrompu',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_void_claws: ['Griffes du néant', 'Une série de coups rapides.'],
    },
  },
  modelHeight: 2.09,
  attacks: [
    blow('attack_void_shard', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_corrupt_surge', 3, 1.5, { reach: 3 }),
    blow('attack_void_claws', 1.8, 0.34, { damage: 1.1 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_glitch'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
