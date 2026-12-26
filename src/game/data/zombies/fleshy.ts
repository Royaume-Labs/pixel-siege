import { blow, type ZombieSpec } from './zombie-spec.ts'

export const FLESHY_ZOMBIE: ZombieSpec = {
  label: 'Zombie charnel',
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  height: 1.9,
  score: 120,
  col: 0x6a8a5a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'La chair à vif, il avance sans rien sentir.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_flesh_bite: ['Morsure vorace', 'Une morsure.'],
      attack_raw_claws: ['Griffes à vif', 'Une série de coups rapides.'],
      attack_sinew_whip: [
        'Fouet de tendons',
        'Frappe plus loin qu’on ne le croit.',
      ],
    },
  },
  modelHeight: 2.06,
  attacks: [
    blow('attack_flesh_bite', 1.4, 0.62, { damage: 1.3, push: 0 }),
    blow('attack_raw_claws', 1.8, 0.34, { damage: 1.1 }),
    blow('attack_sinew_whip', 1.9, 0.95, { reach: 2.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_ooze'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
