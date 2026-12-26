import { blow, type ZombieSpec } from './zombie-spec.ts'

export const LITHIC_ZOMBIE: ZombieSpec = {
  label: 'Zombie lithique',
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  height: 2.26,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Un colosse de pierre qui marche.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_stone_hurl: ['Jet de pierre', 'Un projectile, à quelques pas.'],
      attack_landslide: ['Éboulement', 'Frappe le sol : l’onde vous soulève.'],
      attack_tremor_stomp: ['Secousse', 'Frappe le sol : l’onde vous soulève.'],
    },
  },
  modelHeight: 2.46,
  attacks: [
    blow('attack_stone_hurl', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_landslide', 1.9, 0.81, { reach: 1.6, launch: 6, damage: 1.2 }),
    blow('attack_tremor_stomp', 1.6, 0.74, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_lithic'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
