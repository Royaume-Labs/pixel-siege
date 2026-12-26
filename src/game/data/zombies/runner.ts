import { blow, type ZombieSpec } from './zombie-spec.ts'

export const RUNNER_ZOMBIE: ZombieSpec = {
  label: 'Coureur',
  hp: 160,
  speed: 5.6,
  dmg: 7,
  radius: 0.4,
  height: 1.75,
  score: 130,
  col: 0x9a6a58,
  col2: 0x3a3c46,
  eye: 0xff3c2c,
  lore: {
    description:
      'Un infecté encore souple. Il couvre la distance avant que vous ayez rechargé.',
    behaviour: 'Sprinte sur le joueur et enchaîne des coups courts.',
    abilities: ['Court à quatre pattes quand ses jambes sautent.'],
    resistances: [],
    spawn: 'Sort de terre.',
    blows: {
      attack_claw_right: [
        'Griffe droite',
        'Un coup très rapide du bras droit.',
      ],
      attack_claw_left: [
        'Griffe gauche',
        'Un coup très rapide du bras gauche.',
      ],
      attack_bite: ['Morsure', 'Une morsure au passage.'],
      attack_knee: ['Coup de genou', 'Vous repousse d’un pas.'],
      attack_flurry: ['Rafale', 'Une série de coups frénétiques.'],
    },
  },
  modelHeight: 1.93,
  attacks: [
    blow('attack_claw_right', 0.5, 0.22),
    blow('attack_claw_left', 0.5, 0.22),
    blow('attack_bite', 0.55, 0.27, { damage: 1.3, push: 0 }),
    blow('attack_knee', 0.6, 0.27, { push: 1.2 }),
    blow('attack_flurry', 1.3, 0.31, { damage: 1.8, weight: 0.5 }),
  ],
  clips: {
    idle: ['idle_pant', 'idle_twitch', 'idle_crouched'],
    move: [
      { clip: 'run', speed: 3.55 },
      { clip: 'sprint', speed: 6.37 },
      { clip: 'run_arms_out', speed: 4.11 },
      { clip: 'sprint_arms_back', speed: 6.13 },
    ],
    death: ['death_backward', 'death_forward'],
    headshot: 'death_headshot',
    crawl: 'run_all_fours',
  },
}
