import { blow, type ZombieSpec } from './zombie-spec.ts'

export const BONY_ZOMBIE: ZombieSpec = {
  label: 'Zombie osseux',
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
    description: 'Plus d’os que de chair, et il s’en sert comme d’armes.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_bone_throw: ['Lancer d’os', 'Un projectile, à quelques pas.'],
      attack_bone_claws: ['Griffes d’os', 'Une série de coups rapides.'],
      attack_bone_uppercut: ['Uppercut osseux', 'Vous envoie en l’air.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_bone_throw', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_bone_claws', 1.8, 0.34, { damage: 1.1 }),
    blow('attack_bone_uppercut', 1.4, 0.63, { launch: 9, damage: 1.3 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_bony'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
