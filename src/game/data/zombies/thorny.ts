import { blow, type ZombieSpec } from './zombie-spec.ts'

export const THORNY_ZOMBIE: ZombieSpec = {
  label: 'Zombie épineux',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 2.13,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Hérissé d’épines, mieux vaut ne pas l’approcher.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_spine_volley: [
        'Volée d’épines',
        'Une explosion tout autour de lui.',
      ],
      attack_spine_spin: [
        'Toupie d’épines',
        'Il tourne sur lui-même et balaie autour.',
      ],
      attack_spine_charge: ['Charge hérissée', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 2.31,
  attacks: [
    blow('attack_spine_volley', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_spine_spin', 1.8, 0.75, { reach: 1, push: 2 }),
    blow('attack_spine_charge', 2, 1.25, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_bristle'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
