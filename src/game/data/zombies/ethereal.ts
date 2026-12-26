import { blow, type ZombieSpec } from './zombie-spec.ts'

export const ETHEREAL_ZOMBIE: ZombieSpec = {
  label: 'Zombie éthéré',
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
    description: 'À peine là, et pourtant bien réel.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_drift_dash: ['Glissade spectrale', 'Il se jette sur vous.'],
      attack_cold_wail: ['Plainte glacée', 'Le choc vous repousse.'],
      attack_spirit_bolt: ['Trait d’esprit', 'Un projectile, à quelques pas.'],
    },
  },
  modelHeight: 2.34,
  attacks: [
    blow('attack_drift_dash', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
    blow('attack_cold_wail', 2.4, 0.75, { reach: 3, damage: 0.7, push: 2 }),
    blow('attack_spirit_bolt', 2.1, 1.16, { reach: 3, push: 0.6 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_ethereal'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
