import { blow, type ZombieSpec } from './zombie-spec.ts'

export const ABYSSAL_ZOMBIE: ZombieSpec = {
  label: 'Zombie abyssal',
  hp: 1750,
  speed: 2.88,
  dmg: 21,
  radius: 0.55,
  height: 2.41,
  score: 480,
  col: 0x8a4a52,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Remonté d’un gouffre sans lumière.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_abyss_jet: [
        'Jet des abysses',
        'Un jet continu à courte distance.',
      ],
      attack_deep_lash: [
        'Fouet des profondeurs',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_pressure_orb: [
        'Orbe de pression',
        'Un projectile, à quelques pas.',
      ],
    },
  },
  modelHeight: 2.62,
  attacks: [
    blow('attack_abyss_jet', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_deep_lash', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_pressure_orb', 2.1, 1.16, { reach: 3, push: 0.6 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_abyssal'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
