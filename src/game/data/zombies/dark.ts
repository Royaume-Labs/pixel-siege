import { blow, type ZombieSpec } from './zombie-spec.ts'

export const DARK_ZOMBIE: ZombieSpec = {
  label: 'Zombie ténébreux',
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
    description: 'Il se confond avec la nuit du royaume.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_shadow_step: ['Pas d’ombre', 'Il se jette sur vous.'],
      attack_shadow_lash: [
        'Fouet d’ombre',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_darkness: [
        'Ténèbres',
        'Une invocation qui vous atteint à distance.',
      ],
    },
  },
  modelHeight: 2.34,
  attacks: [
    blow('attack_shadow_step', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
    blow('attack_shadow_lash', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_darkness', 3, 1.5, { reach: 3 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_shadow'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
