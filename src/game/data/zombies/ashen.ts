import { blow, type ZombieSpec } from './zombie-spec.ts'

export const ASHEN_ZOMBIE: ZombieSpec = {
  label: 'Zombie cendreux',
  hp: 500,
  speed: 2.7,
  dmg: 12,
  radius: 0.55,
  height: 2.24,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Gris de cendre, lourd comme un mur calciné.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_cinder_slam: [
        'Choc de scories',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_clinker_throw: [
        'Lancer de mâchefer',
        'Un projectile, à quelques pas.',
      ],
      attack_ash_stomp: [
        'Piétinement de cendres',
        'Frappe le sol : l’onde vous soulève.',
      ],
    },
  },
  modelHeight: 2.44,
  attacks: [
    blow('attack_cinder_slam', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_clinker_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_ash_stomp', 1.6, 0.74, { reach: 1.6, launch: 6, damage: 1.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_ashen'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
