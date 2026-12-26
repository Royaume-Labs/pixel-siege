import { blow, type ZombieSpec } from './zombie-spec.ts'

export const HYBRID_ZOMBIE: ZombieSpec = {
  label: 'Zombie hybride',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 2.13,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Mi-homme, mi-bête : la mutation n’a pas choisi.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_beast_uppercut: ['Uppercut bestial', 'Vous envoie en l’air.'],
      attack_hybrid_claws: ['Griffes hybrides', 'Une série de coups rapides.'],
      attack_hybrid_charge: ['Charge bestiale', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 2.31,
  attacks: [
    blow('attack_beast_uppercut', 1.4, 0.63, { launch: 9, damage: 1.3 }),
    blow('attack_hybrid_claws', 1.8, 0.34, { damage: 1.1 }),
    blow('attack_hybrid_charge', 2, 1.25, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_hybrid'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
