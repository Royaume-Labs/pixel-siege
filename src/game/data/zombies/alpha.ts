import { blow, type ZombieSpec } from './zombie-spec.ts'

export const ALPHA_ZOMBIE: ZombieSpec = {
  label: 'Zombie alpha',
  hp: 1750,
  speed: 2.88,
  dmg: 21,
  radius: 0.55,
  height: 2.4,
  score: 480,
  col: 0x8a4a52,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Le plus fort de la horde. Les autres s’écartent.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_alpha_smash: [
        'Coup de l’alpha',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_alpha_roar: ['Rugissement', 'Le choc vous repousse.'],
      attack_alpha_charge: ['Charge de l’alpha', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 2.61,
  attacks: [
    blow('attack_alpha_smash', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_alpha_roar', 2.4, 0.75, { reach: 3, damage: 0.7, push: 2 }),
    blow('attack_alpha_charge', 2, 1.25, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_dominate'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
