import { blow, type ZombieSpec } from './zombie-spec.ts'

export const LUMINOUS_ZOMBIE: ZombieSpec = {
  label: 'Zombie lumineux',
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
    description: 'Sa lumière aveugle avant qu’il frappe.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_light_orb: ['Orbe de lumière', 'Un projectile, à quelques pas.'],
      attack_blinding_flash: [
        'Éclair aveuglant',
        'Une explosion tout autour de lui.',
      ],
      attack_light_beam: [
        'Rayon de lumière',
        'Un jet continu à courte distance.',
      ],
    },
  },
  modelHeight: 2.16,
  attacks: [
    blow('attack_light_orb', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_blinding_flash', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_light_beam', 2.3, 0.82, { reach: 2, damage: 1.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_luminous'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
