import { blow, type ZombieSpec } from './zombie-spec.ts'

export const MAGNETIC_ZOMBIE: ZombieSpec = {
  label: 'Zombie magnétique',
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
    description: 'Le métal des rues vient se coller à lui.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_magnet_hurl: [
        'Projection de ferraille',
        'Un projectile, à quelques pas.',
      ],
      attack_magnetic_pull: [
        'Attraction',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_polarity_blast: [
        'Onde de polarité',
        'Une explosion tout autour de lui.',
      ],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_magnet_hurl', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_magnetic_pull', 3, 1.5, { reach: 3 }),
    blow('attack_polarity_blast', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_magnetic'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
