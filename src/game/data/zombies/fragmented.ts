import { blow, type ZombieSpec } from './zombie-spec.ts'

export const FRAGMENTED_ZOMBIE: ZombieSpec = {
  label: 'Zombie fragmenté',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  height: 1.89,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Ses morceaux flottent et se recollent.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_fragment_shot: [
        'Tir de fragment',
        'Un projectile, à quelques pas.',
      ],
      attack_debris_spin: [
        'Ronde de débris',
        'Il tourne sur lui-même et balaie autour.',
      ],
      attack_reassemble: ['Recomposition', 'Une explosion tout autour de lui.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_fragment_shot', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_debris_spin', 1.8, 0.75, { reach: 1, push: 2 }),
    blow('attack_reassemble', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_fragmented'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
