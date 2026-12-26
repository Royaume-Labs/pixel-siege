import { blow, type ZombieSpec } from './zombie-spec.ts'

export const MYCELIUM_ZOMBIE: ZombieSpec = {
  label: 'Zombie mycélien',
  hp: 810,
  speed: 2.61,
  dmg: 14,
  radius: 0.55,
  height: 2.28,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Le champignon le commande désormais tout entier.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_mycelium_cloud: [
        'Nuée mycélienne',
        'Une explosion tout autour de lui.',
      ],
      attack_fungal_trap: [
        'Piège fongique',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_cap_toss: ['Lancer de chapeau', 'Un projectile, à quelques pas.'],
    },
  },
  modelHeight: 2.48,
  attacks: [
    blow('attack_mycelium_cloud', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_fungal_trap', 3, 1.5, { reach: 3 }),
    blow('attack_cap_toss', 2.1, 1.16, { reach: 3, push: 0.6 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_mycelial'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
