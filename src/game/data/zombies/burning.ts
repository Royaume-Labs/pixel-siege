import { blow, type ZombieSpec } from './zombie-spec.ts'

export const BURNING_ZOMBIE: ZombieSpec = {
  label: 'Zombie embrasé',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 2.03,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Il brûle sans jamais se consumer.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_fireball_throw: ['Boule de feu', 'Un projectile, à quelques pas.'],
      attack_fire_breath: [
        'Souffle de feu',
        'Un jet continu à courte distance.',
      ],
      attack_immolation: ['Immolation', 'Une explosion tout autour de lui.'],
    },
  },
  modelHeight: 2.21,
  attacks: [
    blow('attack_fireball_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_fire_breath', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_immolation', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_flame_flare'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_burn_out'],
    headshot: 'death_headshot',
  },
}
