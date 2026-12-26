import { blow, type ZombieSpec } from './zombie-spec.ts'

export const LACERATED_ZOMBIE: ZombieSpec = {
  label: 'Zombie lacéré',
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  height: 1.89,
  score: 120,
  col: 0x6a8a5a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Lardé de plaies, il se déchaîne à la moindre odeur de sang.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_torn_claws: ['Griffes déchirées', 'Une série de coups rapides.'],
      attack_bleeding_pounce: ['Bond sanglant', 'Il se jette sur vous.'],
      attack_ragged_bite: ['Morsure en lambeaux', 'Une morsure.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_torn_claws', 1.8, 0.34, { damage: 1.1 }),
    blow('attack_bleeding_pounce', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
    blow('attack_ragged_bite', 1.4, 0.62, { damage: 1.3, push: 0 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_lacerated'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
