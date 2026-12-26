import { blow, type ZombieSpec } from './zombie-spec.ts'

export const KING_ZOMBIE: ZombieSpec = {
  label: 'Le Roi zombie',
  hp: 45000,
  speed: 2.4,
  dmg: 26,
  radius: 1.4,
  height: 5.47,
  score: 20000,
  col: 0x6a3a44,
  col2: 0x2a2a30,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description: 'Le souverain du royaume, mort sur son trône.',
    behaviour: 'Se lève à votre approche et ne lâche plus personne.',
    abilities: ['Trois paliers de vie, de plus en plus durs.'],
    resistances: [],
    spawn: 'Attend sur son trône à la vague 500.',
    blows: {
      attack_royal_cleave: ['Fendoir royal', 'L’épée s’abat à deux mains.'],
      attack_crown_sweep: ['Balayage', 'Un arc immense devant lui.'],
      attack_earthquake_stab: ['Séisme', 'Trois ondes partent de l’épée.'],
      attack_whirlwind: ['Tourbillon', 'Trois tours, épée tendue.'],
      attack_leap_slam: ['Bond écrasant', 'Il retombe sur vous.'],
      attack_tyrant_grab: ['Poigne du tyran', 'Il vous soulève et vous jette.'],
    },
  },
  modelHeight: 5.47,
  // In the order the stages unlock them.
  attacks: [
    blow('attack_royal_cleave', 3.2, 1.48, { damage: 1.5, reach: 2 }),
    blow('attack_crown_sweep', 2.8, 1.24, { damage: 1.2, push: 4, reach: 2.2 }),
    blow('attack_earthquake_stab', 3.8, 1.82, {
      damage: 0.7,
      launch: 5,
      reach: 6,
      hits: [1.82, 2.2, 2.6],
    }),
    blow('attack_whirlwind', 4.2, 1.35, {
      damage: 0.5,
      push: 2,
      reach: 2.5,
      hits: [1.35, 1.9, 2.45, 3],
    }),
    blow('attack_leap_slam', 3.6, 1.78, {
      damage: 1.6,
      launch: 6,
      reach: 8,
      dash: [0.7, 1.75],
    }),
    blow('attack_tyrant_grab', 4, 3.1, {
      damage: 1.8,
      push: 6,
      launch: 9,
      reach: 0.6,
    }),
  ],
  clips: {
    idle: ['idle', 'idle_menace'],
    move: [{ clip: 'charge', speed: 2.5 }],
    death: ['death'],
    headshot: 'death',
    emerge: 'throne_sleep',
    dormant: 'throne_sleep',
    hit: 'hit_light',
  },
}
