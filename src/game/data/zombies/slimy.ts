import { blow, type ZombieSpec } from './zombie-spec.ts'

export const SLIMY_ZOMBIE: ZombieSpec = {
  label: 'Zombie glaireux',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 1.96,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Il suinte une glaire épaisse qui colle à tout.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_mucus_ball: ['Boule de glaire', 'Un projectile, à quelques pas.'],
      attack_mucus_flood: [
        'Vague de glaire',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_mucus_engulf: ['Étreinte gluante', 'Il vous agrippe.'],
    },
  },
  modelHeight: 2.13,
  attacks: [
    blow('attack_mucus_ball', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_mucus_flood', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_mucus_engulf', 1.6, 0.68, {
      reach: 0.8,
      damage: 1.4,
      push: 0,
    }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_mucus'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
