import { blow, type ZombieSpec } from './zombie-spec.ts'

export const BLIZZARD_ZOMBIE: ZombieSpec = {
  label: 'Zombie blizzard',
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  height: 2.14,
  score: 480,
  col: 0x8a4a52,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'L’hiver marche avec lui.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: ['Certains coups portent au-delà du corps à corps.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_blizzard_breath: [
        'Souffle de blizzard',
        'Un jet continu à courte distance.',
      ],
      attack_snowball: ['Boule de neige', 'Un projectile, à quelques pas.'],
      attack_snowstorm: [
        'Tourmente',
        'Il tourne sur lui-même et balaie autour.',
      ],
    },
  },
  modelHeight: 2.33,
  attacks: [
    blow('attack_blizzard_breath', 2.3, 0.82, { reach: 2, damage: 1.2 }),
    blow('attack_snowball', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_snowstorm', 1.8, 0.75, { reach: 1, push: 2 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_blizzard'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
