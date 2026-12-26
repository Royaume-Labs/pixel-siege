import { blow, type ZombieSpec } from './zombie-spec.ts'

export const GEL_ZOMBIE: ZombieSpec = {
  label: 'Zombie gélatineux',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 2.01,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Une gelée qui a gardé forme humaine.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_slime_ball: ['Boule visqueuse', 'Un projectile, à quelques pas.'],
      attack_slime_splash: [
        'Éclaboussure visqueuse',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_engulf: ['Engloutissement', 'Il vous agrippe.'],
    },
  },
  modelHeight: 2.19,
  attacks: [
    blow('attack_slime_ball', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_slime_splash', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_engulf', 1.6, 0.68, { reach: 0.8, damage: 1.4, push: 0 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_wobble'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
