import { blow, type ZombieSpec } from './zombie-spec.ts'

export const VOLATILE_ZOMBIE: ZombieSpec = {
  label: 'Zombie volatil',
  hp: 1750,
  speed: 2.88,
  dmg: 21,
  radius: 0.55,
  height: 2.23,
  score: 480,
  col: 0x8a4a52,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Un rien suffit à le faire détoner.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_volatile_blast: [
        'Détonation',
        'Une explosion tout autour de lui.',
      ],
      attack_fume_breath: [
        'Souffle de vapeurs',
        'Un jet continu à courte distance.',
      ],
      attack_fume_flask: ['Flacon fumant', 'Un projectile, à quelques pas.'],
    },
  },
  modelHeight: 2.42,
  attacks: [
    blow('attack_volatile_blast', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_fume_breath', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_fume_flask', 2.1, 1.16, { reach: 3, push: 0.6 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_volatile'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
