import { blow, type ZombieSpec } from './zombie-spec.ts'

export const CHROMATIC_ZOMBIE: ZombieSpec = {
  label: 'Zombie chromatique',
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  height: 1.99,
  score: 480,
  col: 0x8a4a52,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Toutes les couleurs, et toutes dangereuses.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_prism_bolt: ['Trait de prisme', 'Un projectile, à quelques pas.'],
      attack_rainbow_flash: [
        'Éclair arc-en-ciel',
        'Une explosion tout autour de lui.',
      ],
      attack_spectrum_beam: [
        'Rayon spectral',
        'Un jet continu à courte distance.',
      ],
    },
  },
  modelHeight: 2.16,
  attacks: [
    blow('attack_prism_bolt', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_rainbow_flash', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_spectrum_beam', 2.3, 0.82, { reach: 2, damage: 1.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_chromatic'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
