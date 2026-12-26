import { blow, type ZombieSpec } from './zombie-spec.ts'

export const SCRAP_ZOMBIE: ZombieSpec = {
  label: 'Zombie ferraille',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  height: 2.02,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Rapiécé de tôles et de lames rouillées.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_scrap_throw: [
        'Lancer de ferraille',
        'Un projectile, à quelques pas.',
      ],
      attack_scrap_ram: ['Bélier de tôle', 'Il se jette sur vous.'],
      attack_blade_spin: [
        'Toupie de lames',
        'Il tourne sur lui-même et balaie autour.',
      ],
    },
  },
  modelHeight: 2.2,
  attacks: [
    blow('attack_scrap_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_scrap_ram', 2, 1.25, { reach: 1.8, push: 2.4 }),
    blow('attack_blade_spin', 1.8, 0.75, { reach: 1, push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_scrap'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
