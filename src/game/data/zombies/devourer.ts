import { blow, type ZombieSpec } from './zombie-spec.ts'

export const DEVOURER_ZOMBIE: ZombieSpec = {
  label: 'Zombie dévoreur',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 2.08,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Son ventre est une seconde gueule.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_belly_chomp: ['Gueule du ventre', 'Une morsure.'],
      attack_devour_lunge: ['Ruée vorace', 'Il se jette sur vous.'],
      attack_shovel_claws: [
        'Pelletées de griffes',
        'Une série de coups rapides.',
      ],
    },
  },
  modelHeight: 2.26,
  attacks: [
    blow('attack_belly_chomp', 1.4, 0.62, { damage: 1.3, push: 0 }),
    blow('attack_devour_lunge', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
    blow('attack_shovel_claws', 1.8, 0.34, { damage: 1.1 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_devourer'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
