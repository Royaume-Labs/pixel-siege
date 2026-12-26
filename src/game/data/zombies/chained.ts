import { blow, type ZombieSpec } from './zombie-spec.ts'

export const CHAINED_ZOMBIE: ZombieSpec = {
  label: 'Zombie enchaîné',
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  height: 2.31,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Ses chaînes n’ont pas suffi à le retenir.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_chain_whip: [
        'Fouet de chaîne',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_chain_cyclone: [
        'Cyclone de chaînes',
        'Il tourne sur lui-même et balaie autour.',
      ],
      attack_binding_chains: [
        'Chaînes entravantes',
        'Une invocation qui vous atteint à distance.',
      ],
    },
  },
  modelHeight: 2.51,
  attacks: [
    blow('attack_chain_whip', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_chain_cyclone', 1.8, 0.75, { reach: 1, push: 2 }),
    blow('attack_binding_chains', 3, 1.5, { reach: 3 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_chained'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
