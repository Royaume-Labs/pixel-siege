import { blow, type ZombieSpec } from './zombie-spec.ts'

export const CRAWLING_ZOMBIE: ZombieSpec = {
  label: 'Zombie rampant',
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  height: 0.9,
  score: 120,
  col: 0x6a8a5a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Sans jambes, il rase le sol là où on ne regarde pas.',
    behaviour: 'Rampe vite et vise les jambes.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_ankle_bite: ['Morsure aux chevilles', 'Une morsure.'],
      attack_double_grab: ['Double saisie', 'Il vous agrippe.'],
      attack_crawl_leap: ['Bond rampant', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 0.98,
  attacks: [
    blow('attack_ankle_bite', 1.3, 0.6, { damage: 1.3, push: 0 }),
    blow('attack_double_grab', 1.5, 0.7, { reach: 0.8, damage: 1.4, push: 0 }),
    blow('attack_crawl_leap', 1.6, 0.95, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle', 'idle_look_around', 'idle_crawl_twitch'],
    move: [{ clip: 'crawl_fast', speed: 0.69 }],
    death: ['death_flat', 'death_signature'],
    headshot: 'death_flat',
    emerge: 'spawn_drag',
  },
}
