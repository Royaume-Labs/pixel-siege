import { blow, type ZombieSpec } from './zombie-spec.ts'

export const MIRROR_ZOMBIE: ZombieSpec = {
  label: 'Zombie miroir',
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  height: 1.89,
  score: 480,
  col: 0x8a4a52,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Sa peau de miroir renvoie votre propre visage.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_mirror_shard: [
        'Éclat de miroir',
        'Un projectile, à quelques pas.',
      ],
      attack_mirror_step: ['Pas reflété', 'Il se jette sur vous.'],
      attack_shard_storm: [
        'Tempête d’éclats',
        'Il tourne sur lui-même et balaie autour.',
      ],
    },
  },
  modelHeight: 2.05,
  attacks: [
    blow('attack_mirror_shard', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_mirror_step', 1.6, 0.68, { reach: 1.8, push: 2.4 }),
    blow('attack_shard_storm', 1.8, 0.75, { reach: 1, push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_mirror'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
