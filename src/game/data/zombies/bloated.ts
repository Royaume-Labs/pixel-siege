import { blow, type ZombieSpec } from './zombie-spec.ts'

export const BLOATED_ZOMBIE: ZombieSpec = {
  label: 'Zombie boursouflé',
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  height: 2,
  score: 120,
  col: 0x6a8a5a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Gonflé de bile, chaque pas menace de le faire éclater.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_belly_flop: [
        'Plat ventral',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_bile_vomit: ['Jet de bile', 'Un jet continu à courte distance.'],
      attack_gut_burst: ['Éclatement', 'Une explosion tout autour de lui.'],
    },
  },
  modelHeight: 2.17,
  attacks: [
    blow('attack_belly_flop', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_bile_vomit', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_gut_burst', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_gurgle'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
