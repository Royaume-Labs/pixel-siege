import { blow, type ZombieSpec } from './zombie-spec.ts'

export const CORAL_ZOMBIE: ZombieSpec = {
  label: 'Zombie corallien',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.55,
  height: 2.13,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Le corail a bâti son récif sur son dos.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_coral_spike: [
        'Pointe de corail',
        'Un projectile, à quelques pas.',
      ],
      attack_brine_jet: ['Jet de saumure', 'Un jet continu à courte distance.'],
      attack_reef_burst: [
        'Éclat du récif',
        'Une explosion tout autour de lui.',
      ],
    },
  },
  modelHeight: 2.32,
  attacks: [
    blow('attack_coral_spike', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_brine_jet', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_reef_burst', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_coral'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
