import { blow, type ZombieSpec } from './zombie-spec.ts'

export const SKINNED_ZOMBIE: ZombieSpec = {
  label: 'Zombie écorché',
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
    description: 'La peau arrachée, la rage intacte.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_flayed_frenzy: ['Frénésie', 'Une série de coups rapides.'],
      attack_skinless_bite: ['Morsure nue', 'Une morsure.'],
      attack_flayed_lunge: ['Ruée écorchée', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_flayed_frenzy', 1.8, 0.34, { damage: 1.1 }),
    blow('attack_skinless_bite', 1.4, 0.62, { damage: 1.3, push: 0 }),
    blow('attack_flayed_lunge', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_flayed'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
