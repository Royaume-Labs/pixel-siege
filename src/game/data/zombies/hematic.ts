import { blow, type ZombieSpec } from './zombie-spec.ts'

export const HEMATIC_ZOMBIE: ZombieSpec = {
  label: 'Zombie hématique',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  height: 2.01,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Il manie son propre sang comme une arme.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_blood_spray: [
        'Gerbe de sang',
        'Un jet continu à courte distance.',
      ],
      attack_blood_orb: ['Orbe de sang', 'Un projectile, à quelques pas.'],
      attack_blood_lash: [
        'Fouet de sang',
        'Frappe plus loin qu’on ne le croit.',
      ],
    },
  },
  modelHeight: 2.19,
  attacks: [
    blow('attack_blood_spray', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_blood_orb', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_blood_lash', 1.9, 0.95, { reach: 2.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_hematic'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
