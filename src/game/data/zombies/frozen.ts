import { blow, type ZombieSpec } from './zombie-spec.ts'

export const FROZEN_ZOMBIE: ZombieSpec = {
  label: 'Zombie givré',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 2.04,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Un givre bleu couvre ses plaies ; son souffle glace l’air.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_frost_breath: [
        'Souffle de givre',
        'Un jet continu à courte distance.',
      ],
      attack_ice_throw: ['Lancer de glace', 'Un projectile, à quelques pas.'],
      attack_ice_slam: [
        'Choc de glace',
        'Frappe le sol : l’onde vous soulève.',
      ],
    },
  },
  modelHeight: 2.22,
  attacks: [
    blow('attack_frost_breath', 2.4, 0.85, { reach: 2, damage: 1.2 }),
    blow('attack_ice_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_ice_slam', 1.9, 0.81, { reach: 1.6, launch: 6, damage: 1.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_frost_breath'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_shatter'],
    headshot: 'death_headshot',
  },
}
