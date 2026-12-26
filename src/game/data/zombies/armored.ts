import { blow, type ZombieSpec } from './zombie-spec.ts'

export const ARMORED_ZOMBIE: ZombieSpec = {
  label: 'Blindé',
  hp: 220,
  speed: 2.4,
  dmg: 18,
  radius: 0.55,
  height: 2.15,
  score: 220,
  col: 0x4a4a52,
  col2: 0x2e2e36,
  eye: 0xff3c2c,
  heavy: true,
  modelHeight: 2.2,
  attacks: [
    blow('hook_right', 0.95, 0.43, { push: 1.2 }),
    blow('hook_left', 0.95, 0.43, { push: 1.2 }),
    blow('attack_helmet_bash', 0.8, 0.38, { damage: 1.1 }),
    blow('kick', 0.95, 0.45, { push: 3.2 }),
    blow('hammer_smash', 1.35, 0.67, { damage: 1.6, launch: 6, reach: 0.6 }),
  ],
  clips: {
    idle: ['idle_watch', 'idle_breathe', 'idle_scan'],
    move: [
      { clip: 'run_heavy', speed: 2.12 },
      { clip: 'trot_heavy', speed: 1.1 },
    ],
    death: ['death_backward', 'death_forward', 'death_knees'],
    headshot: 'death_headshot',
  },
}
