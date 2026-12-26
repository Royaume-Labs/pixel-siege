import { blow, type ZombieSpec } from './zombie-spec.ts'

export const SMOKING_ZOMBIE: ZombieSpec = {
  label: 'Zombie fumant',
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  height: 2.15,
  score: 480,
  col: 0x8a4a52,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Une fumée grasse s’échappe de ses fentes.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_smoke_screen: [
        'Rideau de fumée',
        'Un jet continu à courte distance.',
      ],
      attack_cinder_throw: [
        'Lancer de cendres',
        'Un projectile, à quelques pas.',
      ],
      attack_backdraft: [
        'Retour de flamme',
        'Une explosion tout autour de lui.',
      ],
    },
  },
  modelHeight: 2.34,
  attacks: [
    blow('attack_smoke_screen', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_cinder_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_backdraft', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_smoky'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
