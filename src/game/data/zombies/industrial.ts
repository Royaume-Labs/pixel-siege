import { blow, type ZombieSpec } from './zombie-spec.ts'

export const INDUSTRIAL_ZOMBIE: ZombieSpec = {
  label: 'Zombie industriel',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  height: 1.96,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Une chaudière greffée crache encore sa vapeur.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_steam_blast: [
        'Jet de vapeur',
        'Un jet continu à courte distance.',
      ],
      attack_piston_slam: [
        'Coup de piston',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_furnace_charge: [
        'Charge de la fournaise',
        'Il se jette sur vous.',
      ],
    },
  },
  modelHeight: 2.13,
  attacks: [
    blow('attack_steam_blast', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_piston_slam', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_furnace_charge', 2, 1.25, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_industrial'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
