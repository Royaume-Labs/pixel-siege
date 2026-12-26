import { blow, type ZombieSpec } from './zombie-spec.ts'

export const ANCIENT_ZOMBIE: ZombieSpec = {
  label: 'Zombie antique',
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  height: 2.23,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Un mort d’un autre âge, chargé de reliques.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_ancient_curse: [
        'Malédiction',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_temple_slam: [
        'Colère du temple',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_relic_throw: [
        'Lancer de relique',
        'Un projectile, à quelques pas.',
      ],
    },
  },
  modelHeight: 2.42,
  attacks: [
    blow('attack_ancient_curse', 3, 1.5, { reach: 3 }),
    blow('attack_temple_slam', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_relic_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_ancient'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
