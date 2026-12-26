import { blow, type ZombieSpec } from './zombie-spec.ts'

export const SCREAMER_ZOMBIE: ZombieSpec = {
  label: 'Zombie hurleur',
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
    description: 'Son cri vous traverse avant qu’il n’arrive.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_shriek: ['Hurlement', 'Le choc vous repousse.'],
      attack_screech_leap: ['Bond hurlant', 'Il se jette sur vous.'],
      attack_claw_frenzy: ['Griffes folles', 'Une série de coups rapides.'],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_shriek', 2.4, 0.75, { reach: 3, damage: 0.7, push: 2 }),
    blow('attack_screech_leap', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
    blow('attack_claw_frenzy', 1.8, 0.34, { damage: 1.1 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_howl'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
