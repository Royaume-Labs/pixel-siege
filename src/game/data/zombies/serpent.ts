import { blow, type ZombieSpec } from './zombie-spec.ts'

export const SERPENT_ZOMBIE: ZombieSpec = {
  label: 'Zombie serpentin',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 2.1,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Des serpents remplacent ce qu’il a perdu.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_snake_strike: [
        'Frappe du serpent',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_venom_spit: [
        'Crachat de venin',
        'Un jet continu à courte distance.',
      ],
      attack_viper_claws: ['Griffes de vipère', 'Une série de coups rapides.'],
    },
  },
  modelHeight: 2.28,
  attacks: [
    blow('attack_snake_strike', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_venom_spit', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_viper_claws', 1.8, 0.34, { damage: 1.1 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_serpent'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
