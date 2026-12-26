import { blow, type ZombieSpec } from './zombie-spec.ts'

export const PUTRID_ZOMBIE: ZombieSpec = {
  label: 'Zombie putride',
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  height: 1.94,
  score: 120,
  col: 0x6a8a5a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Il pourrit sur pied et l’air se gâte autour de lui.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_rot_vomit: [
        'Vomi de pourriture',
        'Un jet continu à courte distance.',
      ],
      attack_stench_burst: [
        'Bouffée fétide',
        'Une explosion tout autour de lui.',
      ],
      attack_putrid_bite: ['Morsure putride', 'Une morsure.'],
    },
  },
  modelHeight: 2.11,
  attacks: [
    blow('attack_rot_vomit', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_stench_burst', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_putrid_bite', 1.4, 0.62, { damage: 1.3, push: 0 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_putrid'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
