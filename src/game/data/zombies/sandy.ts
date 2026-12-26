import { blow, type ZombieSpec } from './zombie-spec.ts'

export const SANDY_ZOMBIE: ZombieSpec = {
  label: 'Zombie sableux',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 1.89,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Le sable coule de ses blessures.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_sand_ball: ['Boule de sable', 'Un projectile, à quelques pas.'],
      attack_sand_wave: [
        'Vague de sable',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_sandstorm: [
        'Tempête de sable',
        'Il tourne sur lui-même et balaie autour.',
      ],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_sand_ball', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_sand_wave', 1.9, 0.81, { reach: 1.6, launch: 6, damage: 1.2 }),
    blow('attack_sandstorm', 1.8, 0.75, { reach: 1, push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_crumble'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
