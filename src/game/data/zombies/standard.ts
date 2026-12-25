import { blow, type ZombieSpec } from './zombie-spec.ts'

export const STANDARD_ZOMBIE: ZombieSpec = {
  label: 'Zombie',
  hp: 62,
  speed: 3.1,
  dmg: 10,
  radius: 0.46,
  height: 1.9,
  score: 100,
  col: 0x8a6a5a,
  col2: 0x4a4650,
  eye: 0xff3c2c,
  modelHeight: 2.07,
  attacks: [
    blow('attack_claw_right', 1.15, 0.5),
    blow('attack_claw_left', 1.15, 0.5),
    blow('attack_double_claw', 1.35, 0.62, { damage: 1.4, push: 1 }),
    blow('attack_bite', 1.3, 0.55, { damage: 1.2, push: 0 }),
    blow('attack_headbutt', 1.05, 0.45),
  ],
  clips: {
    idle: ['idle_breathe', 'idle_twitch', 'idle_slump', 'idle_sniff'],
    // Speeds are those the clip covers, in metres per second.
    move: [
      { clip: 'run', speed: 2.03 },
      { clip: 'run_dead_arms', speed: 1.74 },
      { clip: 'run_feral', speed: 1.54 },
    ],
    death: ['death_backward', 'death_forward', 'death_knees', 'death_spin'],
    headshot: 'death_headshot',
    crawl: 'crawl',
  },
}
