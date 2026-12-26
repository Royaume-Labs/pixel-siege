import { blow, type ZombieSpec } from './zombie-spec.ts'

export const BIOCHEMICAL_ZOMBIE: ZombieSpec = {
  label: 'Zombie biochimique',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 1.89,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Un cobaye échappé, plein de réactifs instables.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_chemical_spray: [
        'Jet chimique',
        'Un jet continu à courte distance.',
      ],
      attack_vial_bomb: ['Fiole explosive', 'Un projectile, à quelques pas.'],
      attack_reagent_blast: [
        'Réaction en chaîne',
        'Une explosion tout autour de lui.',
      ],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_chemical_spray', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_vial_bomb', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_reagent_blast', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_biochemical'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
