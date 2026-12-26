import { blow, type ZombieSpec } from './zombie-spec.ts'

export const CARNIVOROUS_ZOMBIE: ZombieSpec = {
  label: 'Zombie carnivore',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  height: 1.97,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Une plante carnivore a pris la place de sa gueule.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_plant_chomp: ['Mâchoire végétale', 'Une morsure.'],
      attack_tendril_grab: [
        'Saisie des vrilles',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_digestive_spray: [
        'Suc digestif',
        'Un jet continu à courte distance.',
      ],
    },
  },
  modelHeight: 2.14,
  attacks: [
    blow('attack_plant_chomp', 1.4, 0.62, { damage: 1.3, push: 0 }),
    blow('attack_tendril_grab', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_digestive_spray', 2.3, 0.82, { reach: 2, damage: 1.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_carnivorous'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
