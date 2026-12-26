import { blow, type ZombieSpec } from './zombie-spec.ts'

export const CRACKED_ZOMBIE: ZombieSpec = {
  label: 'Zombie fissuré',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 1.93,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Sa peau de roche se fend à chaque coup.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_quake: ['Séisme', 'Frappe le sol : l’onde vous soulève.'],
      attack_rock_throw: ['Jet de roc', 'Un projectile, à quelques pas.'],
      attack_stone_headbutt: [
        'Coup de crâne de pierre',
        'Un coup de tête sec.',
      ],
    },
  },
  modelHeight: 2.1,
  attacks: [
    blow('attack_quake', 1.9, 0.81, { reach: 1.6, launch: 6, damage: 1.2 }),
    blow('attack_rock_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_stone_headbutt', 1.4, 0.6, { push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_creak'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
