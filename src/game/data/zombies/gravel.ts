import { blow, type ZombieSpec } from './zombie-spec.ts'

export const GRAVEL_ZOMBIE: ZombieSpec = {
  label: 'Zombie de gravats',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.55,
  height: 2.18,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Un géant de gravats soudés.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_gravel_throw: ['Jet de gravats', 'Un projectile, à quelques pas.'],
      attack_stone_whirl: [
        'Tourbillon de pierres',
        'Il tourne sur lui-même et balaie autour.',
      ],
      attack_shrapnel: ['Mitraille', 'Une explosion tout autour de lui.'],
    },
  },
  modelHeight: 2.37,
  attacks: [
    blow('attack_gravel_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_stone_whirl', 1.8, 0.75, { reach: 1, push: 2 }),
    blow('attack_shrapnel', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_gravel'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
