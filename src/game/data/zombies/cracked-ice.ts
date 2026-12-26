import { blow, type ZombieSpec } from './zombie-spec.ts'

export const CRACKED_ICE_ZOMBIE: ZombieSpec = {
  label: 'Zombie de glace fêlée',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 2.08,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Un bloc de glace fendu qui tient encore debout.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_ice_fragment: ['Éclat de glace', 'Un projectile, à quelques pas.'],
      attack_frost_shatter: [
        'Bris de givre',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_shard_nova: ['Nova d’éclats', 'Une explosion tout autour de lui.'],
    },
  },
  modelHeight: 2.26,
  attacks: [
    blow('attack_ice_fragment', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_frost_shatter', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_shard_nova', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_cracked_ice'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
