import { blow, type ZombieSpec } from './zombie-spec.ts'

export const WINGED_ZOMBIE: ZombieSpec = {
  label: 'Zombie ailé',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 1.89,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Des ailes déchirées lui ont poussé dans le dos.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_dive: ['Piqué', 'Il se jette sur vous.'],
      attack_screech_gust: [
        'Rafale stridente',
        'Un jet continu à courte distance.',
      ],
      attack_wing_slash: [
        'Coup d’ailes',
        'Il tourne sur lui-même et balaie autour.',
      ],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_dive', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
    blow('attack_screech_gust', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_wing_slash', 1.8, 0.75, { reach: 1, push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_winged'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
