import { blow, type ZombieSpec } from './zombie-spec.ts'

export const HORNED_ZOMBIE: ZombieSpec = {
  label: 'Zombie cornu',
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.55,
  height: 2.13,
  score: 340,
  col: 0x8a6a3a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Des cornes lui ont percé le crâne.',
    behaviour: 'Avance au pas lourd et frappe fort.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_horn_charge: ['Charge à cornes', 'Il se jette sur vous.'],
      attack_horn_toss: ['Coup de cornes', 'Vous envoie en l’air.'],
      attack_horn_butt: ['Coup de front', 'Un coup de tête sec.'],
    },
  },
  modelHeight: 2.32,
  attacks: [
    blow('attack_horn_charge', 2, 1.25, { reach: 1.8, push: 2.4 }),
    blow('attack_horn_toss', 1.4, 0.63, { launch: 9, damage: 1.3 }),
    blow('attack_horn_butt', 1.4, 0.6, { push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_horned'],
    move: [
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'trot', speed: 0.92 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
