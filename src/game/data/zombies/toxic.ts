import { blow, type ZombieSpec } from './zombie-spec.ts'

export const TOXIC_ZOMBIE: ZombieSpec = {
  label: 'Zombie toxique',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 2.12,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Ses veines vertes débordent de poison.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_toxic_vomit: ['Vomi toxique', 'Un jet continu à courte distance.'],
      attack_poison_bomb: ['Bombe de poison', 'Un projectile, à quelques pas.'],
      attack_gas_burst: [
        'Explosion de gaz',
        'Une explosion tout autour de lui.',
      ],
    },
  },
  modelHeight: 2.3,
  attacks: [
    blow('attack_toxic_vomit', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_poison_bomb', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_gas_burst', 2.4, 1.12, { reach: 2, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_fume'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
