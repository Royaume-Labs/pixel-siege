import { blow, type ZombieSpec } from './zombie-spec.ts'

export const PARASITE_ZOMBIE: ZombieSpec = {
  label: 'Zombie parasité',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 2.09,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Quelque chose vit en lui et cherche un autre hôte.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_parasite_lash: [
        'Fouet parasite',
        'Frappe plus loin qu’on ne le croit.',
      ],
      attack_parasite_launch: [
        'Lâcher de parasite',
        'Une invocation qui vous atteint à distance.',
      ],
      attack_host_bite: ['Morsure de l’hôte', 'Une morsure.'],
    },
  },
  modelHeight: 2.27,
  attacks: [
    blow('attack_parasite_lash', 1.9, 0.95, { reach: 2.2 }),
    blow('attack_parasite_launch', 3, 1.5, { reach: 3 }),
    blow('attack_host_bite', 1.4, 0.62, { damage: 1.3, push: 0 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_parasite'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
