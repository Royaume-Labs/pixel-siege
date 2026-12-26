import { blow, type ZombieSpec } from './zombie-spec.ts'

export const NECROTIC_ZOMBIE: ZombieSpec = {
  label: 'Zombie nécrotique',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  height: 1.89,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'La mort elle-même semble parler à travers lui.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_death_bolt: ['Trait de mort', 'Un projectile, à quelques pas.'],
      attack_raise_dead: [
        'Appel des morts',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_rot_bite: ['Morsure nécrosée', 'Une morsure.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_death_bolt', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_raise_dead', 3, 1.5, { reach: 3 }),
    blow('attack_rot_bite', 1.4, 0.62, { damage: 1.3, push: 0 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_ritual'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
