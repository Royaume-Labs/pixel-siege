import { blow, type ZombieSpec } from './zombie-spec.ts'

export const RUNIC_ZOMBIE: ZombieSpec = {
  label: 'Zombie runique',
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  height: 2.01,
  score: 480,
  col: 0x8a4a52,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Des runes anciennes brûlent sur sa peau.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_rune_bolt: ['Trait runique', 'Un projectile, à quelques pas.'],
      attack_rune_circle: [
        'Cercle de runes',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_rune_quake: [
        'Séisme runique',
        'Frappe le sol : l’onde vous soulève.',
      ],
    },
  },
  modelHeight: 2.18,
  attacks: [
    blow('attack_rune_bolt', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_rune_circle', 3, 1.5, { reach: 3 }),
    blow('attack_rune_quake', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_runic'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
