import { blow, type ZombieSpec } from './zombie-spec.ts'

export const AQUATIC_ZOMBIE: ZombieSpec = {
  label: 'Zombie aquatique',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 1.94,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Remonté des douves, couvert d’algues.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_water_jet: ['Jet d’eau', 'Un jet continu à courte distance.'],
      attack_weed_lash: [
        'Fouet d’algues',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_water_orb: ['Orbe d’eau', 'Un projectile, à quelques pas.'],
    },
  },
  modelHeight: 2.11,
  attacks: [
    blow('attack_water_jet', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_weed_lash', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_water_orb', 2.1, 1.16, { reach: 3, push: 0.6 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_drip'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
