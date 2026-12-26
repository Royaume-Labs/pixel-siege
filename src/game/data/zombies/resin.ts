import { blow, type ZombieSpec } from './zombie-spec.ts'

export const RESIN_ZOMBIE: ZombieSpec = {
  label: 'Zombie résineux',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 1.96,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Figé à demi dans l’ambre, il force pour avancer.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_resin_glob: ['Jet de résine', 'Un projectile, à quelques pas.'],
      attack_amber_slam: [
        'Choc d’ambre',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_amber_headbutt: ['Coup de tête d’ambre', 'Un coup de tête sec.'],
    },
  },
  modelHeight: 2.13,
  attacks: [
    blow('attack_resin_glob', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_amber_slam', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_amber_headbutt', 1.4, 0.6, { push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_resin'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
