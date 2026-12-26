import { blow, type ZombieSpec } from './zombie-spec.ts'

export const SWAMP_ZOMBIE: ZombieSpec = {
  label: 'Zombie marécageux',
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
    description: 'Couvert de vase, il sent le marais.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_mud_ball: ['Boule de vase', 'Un projectile, à quelques pas.'],
      attack_swamp_gas: ['Gaz des marais', 'Un jet continu à courte distance.'],
      attack_bog_drag: ['Traction fangeuse', 'Il vous agrippe.'],
    },
  },
  modelHeight: 2.11,
  attacks: [
    blow('attack_mud_ball', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_swamp_gas', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_bog_drag', 1.6, 0.68, { reach: 0.8, damage: 1.4, push: 0 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_swamp'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
