import { blow, type ZombieSpec } from './zombie-spec.ts'

export const RADIOACTIVE_ZOMBIE: ZombieSpec = {
  label: 'Zombie radioactif',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 2.14,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Il luit dans le noir, et ce n’est pas bon signe.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_isotope: ['Isotope', 'Un projectile, à quelques pas.'],
      attack_meltdown: ['Fusion', 'Une explosion tout autour de lui.'],
      attack_gamma_breath: [
        'Souffle gamma',
        'Un jet continu à courte distance.',
      ],
    },
  },
  modelHeight: 2.33,
  attacks: [
    blow('attack_isotope', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_meltdown', 2.4, 1.12, { reach: 2, push: 2.4 }),
    blow('attack_gamma_breath', 2.3, 0.82, { reach: 2, damage: 1.2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_critical'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
