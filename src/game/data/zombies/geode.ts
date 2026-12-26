import { blow, type ZombieSpec } from './zombie-spec.ts'

export const GEODE_ZOMBIE: ZombieSpec = {
  label: 'Zombie géode',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 2.07,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Une carapace de pierre ouverte sur un cœur scintillant.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_geode_shard: ['Éclat de géode', 'Un projectile, à quelques pas.'],
      attack_geode_eruption: [
        'Éruption minérale',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_geode_nova: ['Nova de géode', 'Une explosion tout autour de lui.'],
    },
  },
  modelHeight: 2.25,
  attacks: [
    blow('attack_geode_shard', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_geode_eruption', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_geode_nova', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_geode'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
