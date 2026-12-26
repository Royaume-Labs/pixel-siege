import { blow, type ZombieSpec } from './zombie-spec.ts'

export const TAR_ZOMBIE: ZombieSpec = {
  label: 'Zombie goudronneux',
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
    description: 'Une poix noire le recouvre et englue tout.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_tar_glob: ['Boule de goudron', 'Un projectile, à quelques pas.'],
      attack_tar_splash: [
        'Éclaboussure',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_tar_engulf: ['Étreinte de poix', 'Il vous agrippe.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_tar_glob', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_tar_splash', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_tar_engulf', 1.6, 0.68, { reach: 0.8, damage: 1.4, push: 0 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_tar'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
