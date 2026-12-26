import { blow, type ZombieSpec } from './zombie-spec.ts'

export const DUNE_ZOMBIE: ZombieSpec = {
  label: 'Zombie dunaire',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 2,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Drapé de bandes usées par le désert.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_dune_blind: [
        'Poignée aveuglante',
        'Un projectile, à quelques pas.',
      ],
      attack_dune_devil: [
        'Tourbillon des dunes',
        'Il tourne sur lui-même et balaie autour.',
      ],
      attack_wrap_lash: [
        'Fouet de bandelettes',
        'Frappe plus loin qu’on ne le croit.',
      ],
    },
  },
  modelHeight: 2.17,
  attacks: [
    blow('attack_dune_blind', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_dune_devil', 1.8, 0.75, { reach: 1, push: 2 }),
    blow('attack_wrap_lash', 1.9, 0.95, { reach: 2.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_dune'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
