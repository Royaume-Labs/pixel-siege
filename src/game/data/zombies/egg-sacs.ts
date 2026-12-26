import { blow, type ZombieSpec } from './zombie-spec.ts'

export const EGG_SACS_ZOMBIE: ZombieSpec = {
  label: 'Zombie couveur',
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  height: 1.89,
  score: 120,
  col: 0x6a8a5a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Des poches d’œufs pendent à son dos.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_sac_burst: ['Poche éclatée', 'Une explosion tout autour de lui.'],
      attack_egg_throw: ['Lancer d’œufs', 'Un projectile, à quelques pas.'],
      attack_heavy_rush: ['Ruée pesante', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_sac_burst', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_egg_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_heavy_rush', 2, 1.25, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_egg_sacs'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
