import { blow, type ZombieSpec } from './zombie-spec.ts'

export const CRYSTAL_ZOMBIE: ZombieSpec = {
  label: 'Zombie cristallin',
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  height: 2.04,
  score: 230,
  col: 0x6a5a8a,
  col2: 0x3a3a44,
  eye: 0xff3c2c,
  lore: {
    description: 'Des cristaux ont percé sa chair de part en part.',
    behaviour: 'Fonce sur le joueur et varie ses trois coups.',
    abilities: [
      'Certains coups portent au-delà du corps à corps.',
      'Certains coups vous projettent en l’air.',
    ],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_crystal_shard: [
        'Éclat de cristal',
        'Un projectile, à quelques pas.',
      ],
      attack_crystal_spikes: [
        'Pics de cristal',
        'Frappe le sol : l’onde vous soulève.',
      ],
      attack_crystal_ram: ['Bélier de cristal', 'Il se jette sur vous.'],
    },
  },
  modelHeight: 2.22,
  attacks: [
    blow('attack_crystal_shard', 2.1, 1.16, { reach: 3, push: 0.6 }),
    blow('attack_crystal_spikes', 1.9, 0.81, {
      reach: 1.6,
      launch: 6,
      damage: 1.2,
    }),
    blow('attack_crystal_ram', 2, 1.25, { reach: 1.8, push: 2.4 }),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_resonate'],
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_signature'],
    headshot: 'death_headshot',
  },
}
