import { blow, type ZombieSpec } from './zombie-spec.ts'

export const BURNT_ZOMBIE: ZombieSpec = {
  label: 'Zombie incendié',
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
    description: 'Rescapé des bûchers, il fume encore.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_ember_throw: ['Jet de braises', 'Un projectile, à quelques pas.'],
      attack_ash_breath: [
        'Souffle de cendres',
        'Un jet continu à courte distance.',
      ],
      attack_scorch_dash: ['Charge brûlante', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_ember_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_ash_breath', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_scorch_dash', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_charred'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
