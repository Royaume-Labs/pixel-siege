import { blow, type ZombieSpec } from './zombie-spec.ts'

export const MUTANT_ZOMBIE: ZombieSpec = {
  label: 'Mutant',
  hp: 2000,
  speed: 2.6,
  dmg: 24,
  radius: 0.95,
  height: 2.9,
  score: 420,
  col: 0xc08a76,
  col2: 0x3a343a,
  eye: 0xff3c2c,
  heavy: true,
  lore: {
    description:
      'La mutation a triplé sa masse. Chacun de ses pas fait trembler le pavé.',
    behaviour: 'Charge en galop et frappe de tout son poids.',
    abilities: [
      'Sous la moitié de sa vie, il ne porte plus que les coups qui projettent.',
    ],
    resistances: ['Très grande réserve de vie.'],
    spawn: 'Sort de terre, rarement.',
    blows: {
      punch_right: ['Poing droit', 'Un direct qui repousse.'],
      punch_left: ['Poing gauche', 'Un direct qui repousse.'],
      backhand: ['Revers', 'Vous balaie loin de lui.'],
      uppercut: ['Uppercut', 'Vous projette à plus de deux mètres de haut.'],
      ground_slam: [
        'Choc au sol',
        'Une onde de choc à large portée qui soulève.',
      ],
      stomp: ['Piétinement', 'Le sol se dérobe sous vous.'],
    },
  },
  modelHeight: 2.16,
  attacks: [
    blow('punch_right', 1.3, 0.63, { push: 1.6 }),
    blow('punch_left', 1.3, 0.63, { push: 1.6 }),
    blow('backhand', 1.3, 0.62, { push: 3.2 }),
    // Sends the victim about 2.5 metres up.
    blow('uppercut', 1.4, 0.63, { damage: 1.4, launch: 11.2, weight: 1.5 }),
    blow('ground_slam', 2, 0.97, { damage: 1.2, launch: 7, reach: 1.8 }),
    blow('stomp', 1.4, 0.69, { launch: 4, reach: 0.8 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_knuckles_ground', 'idle_roll_shoulders'],
    move: [{ clip: 'run_gorilla', speed: 3.76 }],
    death: ['death_backward', 'death_forward'],
    headshot: 'death_headshot',
  },
}
