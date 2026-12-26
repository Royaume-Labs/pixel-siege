import { blow, type ZombieSpec } from './zombie-spec.ts'

export const ALBINO_ZOMBIE: ZombieSpec = {
  label: 'Zombie albinos',
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  height: 1.89,
  score: 480,
  col: 0x8a4a52,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Blanc comme la craie, les nerfs à nu.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_nerve_lash: [
        'Fouet nerveux',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_pale_pounce: ['Bond blême', 'Il se jette sur vous.'],
      attack_pale_bite: ['Morsure pâle', 'Une morsure.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_nerve_lash', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_pale_pounce', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
    blow('attack_pale_bite', 1.4, 0.62, { damage: 1.3, push: 0 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_albino'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
