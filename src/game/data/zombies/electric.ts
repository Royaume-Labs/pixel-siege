import { blow, type ZombieSpec } from './zombie-spec.ts'

export const ELECTRIC_ZOMBIE: ZombieSpec = {
  label: 'Zombie électrique',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 2.11,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'La foudre reste prisonnière de son corps.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_ball_lightning: [
        'Foudre en boule',
        'Un projectile, à quelques pas.',
      ],
      attack_discharge: ['Décharge', 'Une explosion tout autour de lui.'],
      attack_shock_dash: ['Charge électrique', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 2.29,
  attacks: [
    blow('attack_ball_lightning', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_discharge', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_shock_dash', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_charge_up'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
