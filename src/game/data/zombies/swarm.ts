import { blow, type ZombieSpec } from './zombie-spec.ts'

export const SWARM_ZOMBIE: ZombieSpec = {
  label: 'Zombie essaim',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 2.08,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Un essaim entier niche dans sa poitrine.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_swarm_send: [
        'Envoi de l’essaim',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_insect_breath: [
        'Souffle d’insectes',
        'Un jet continu à courte distance.',
      ],
      attack_infested_claws: [
        'Griffes infestées',
        'Une série de coups rapides.',
      ],
    },
  },
  modelHeight: 2.26,
  attacks: [
    blow('attack_swarm_send', 3, 1.5, { reach: 3 }),
    blow('attack_insect_breath', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_infested_claws', 1.8, 0.34, { damage: 1.1 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_infested'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
