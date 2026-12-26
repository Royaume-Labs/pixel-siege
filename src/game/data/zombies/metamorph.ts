import { blow, type ZombieSpec } from './zombie-spec.ts'

export const METAMORPH_ZOMBIE: ZombieSpec = {
  label: 'Zombie métamorphe',
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  height: 2.39,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Son corps change de forme à chaque pas.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_tentacle_slam: [
        'Choc de tentacule',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_tentacle_whirl: [
        'Moulinet de tentacules',
        'Il tourne sur lui-même et balaie autour.',
      ],
      attack_morph_grab: ['Saisie mouvante', 'Il vous agrippe.'],
    },
  },
  modelHeight: 2.6,
  attacks: [
    blow('attack_tentacle_slam', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_tentacle_whirl', 1.8, 0.75, { reach: 1, push: 2 }),
    blow('attack_morph_grab', 1.6, 0.68, { reach: 0.8, damage: 1.4, push: 0 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_morph'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
