import { blow, type ZombieSpec } from './zombie-spec.ts'

export const REGENERATING_ZOMBIE: ZombieSpec = {
  label: 'Zombie régénérant',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 1.95,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Sa chair se referme sous vos yeux.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_tendril_lash: [
        'Fouet de filaments',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_frenzied_claws: [
        'Griffes frénétiques',
        'Une série de coups rapides.',
      ],
      attack_leech_grab: ['Saisie sangsue', 'Il vous agrippe.'],
    },
  },
  modelHeight: 2.12,
  attacks: [
    blow('attack_tendril_lash', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_frenzied_claws', 1.8, 0.34, { damage: 1.1 }),
    blow('attack_leech_grab', 1.6, 0.68, { reach: 0.8, damage: 1.4, push: 0 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_regenerate'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
