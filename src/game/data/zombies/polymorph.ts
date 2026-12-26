import { blow, type ZombieSpec } from './zombie-spec.ts'

export const POLYMORPH_ZOMBIE: ZombieSpec = {
  label: 'Zombie polymorphe',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.55,
  height: 2.2,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Une masse de chair qui hésite entre plusieurs corps.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_flesh_whip: [
        'Fouet de chair',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_mass_slam: [
        'Choc de masse',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_mass_whirl: [
        'Tournoiement',
        'Il tourne sur lui-même et balaie autour.',
      ],
    },
  },
  modelHeight: 2.39,
  attacks: [
    blow('attack_flesh_whip', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_mass_slam', 1.9, 0.81, { reach: 1.6, launch: 6, damage: 1.2 }),
    blow('attack_mass_whirl', 1.8, 0.75, { reach: 1, push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_polymorph'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
