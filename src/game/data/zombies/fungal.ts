import { blow, type ZombieSpec } from './zombie-spec.ts'

export const FUNGAL_ZOMBIE: ZombieSpec = {
  label: 'Zombie fongique',
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  height: 2.17,
  score: 160,
  col: 0x5a7a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Des champignons ont pris racine dans ses épaules.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_spore_burst: [
        'Nuage de spores',
        'Une explosion tout autour de lui.',
      ],
      attack_spore_cough: [
        'Toux de spores',
        'Un jet continu à courte distance.',
      ],
      attack_shroom_throw: [
        'Lancer de champignon',
        'Un projectile, à quelques pas.',
      ],
    },
  },
  modelHeight: 2.36,
  attacks: [
    blow('attack_spore_burst', 2, 0.98, { reach: 2, push: 2.4 }),
    blow('attack_spore_cough', 1.5, 0.66, { reach: 2, damage: 1.2 }),
    blow('attack_shroom_throw', 2.6, 1.3, { reach: 3, push: 0.6 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_scratch_shroom'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_spore_burst'],
    headshot: 'death_headshot',
  },
}
