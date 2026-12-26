import { blow, type ZombieSpec } from './zombie-spec.ts'

export const BLIND_ZOMBIE: ZombieSpec = {
  label: 'Zombie aveugle',
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  height: 1.9,
  score: 120,
  col: 0x6a8a5a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Il ne voit rien et frappe au son, à l’aveugle.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_blind_flail: ['Moulinets aveugles', 'Une série de coups rapides.'],
      attack_sound_lunge: ['Ruée au son', 'Il se jette sur vous.'],
      attack_blind_ram: ['Coup de tête aveugle', 'Un coup de tête sec.'],
    },
  },
  modelHeight: 2.06,
  attacks: [
    blow('attack_blind_flail', 1.8, 0.34, { damage: 1.1 }),
    blow('attack_sound_lunge', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
    blow('attack_blind_ram', 1.4, 0.6, { push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_listen'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
