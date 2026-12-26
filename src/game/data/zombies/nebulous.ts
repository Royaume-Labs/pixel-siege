import { blow, type ZombieSpec } from './zombie-spec.ts'

export const NEBULOUS_ZOMBIE: ZombieSpec = {
  label: 'Zombie nébuleux',
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  height: 2.25,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Un corps de brume aux contours incertains.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_nebula_breath: [
        'Souffle nébuleux',
        'Un jet continu à courte distance.',
      ],
      attack_void_orb: ['Orbe du vide', 'Un projectile, à quelques pas.'],
      attack_mist_step: ['Pas de brume', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 2.45,
  attacks: [
    blow('attack_nebula_breath', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_void_orb', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_mist_step', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_nebulous'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
