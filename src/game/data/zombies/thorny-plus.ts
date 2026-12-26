import { blow, type ZombieSpec } from './zombie-spec.ts'

export const THORNY_PLUS_ZOMBIE: ZombieSpec = {
  label: 'Zombie épineux ++',
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  height: 2.12,
  score: 480,
  col: 0x8a4a52,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Un roncier vivant, pire que son cousin épineux.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_vine_whip: [
        'Fouet de ronce',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_thorn_volley: [
        'Volée de ronces',
        'Une explosion tout autour de lui.',
      ],
      attack_bramble_spin: [
        'Roncier tournoyant',
        'Il tourne sur lui-même et balaie autour.',
      ],
    },
  },
  modelHeight: 2.3,
  attacks: [
    blow('attack_vine_whip', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_thorn_volley', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_bramble_spin', 1.8, 0.75, { reach: 1, push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_bramble'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
