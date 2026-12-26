import { blow, type ZombieSpec } from './zombie-spec.ts'

export const ROOT_ZOMBIE: ZombieSpec = {
  label: 'Zombie enraciné',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 2.09,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Des racines le traversent et fouillent le sol.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_root_lash: [
        'Fouet de racine',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_root_burst: [
        'Racines jaillissantes',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_branch_claws: [
        'Griffes de branches',
        'Une série de coups rapides.',
      ],
    },
  },
  modelHeight: 2.27,
  attacks: [
    blow('attack_root_lash', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_root_burst', 3, 1.5, { reach: 3 }),
    blow('attack_branch_claws', 1.8, 0.34, { damage: 1.1 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_root'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
