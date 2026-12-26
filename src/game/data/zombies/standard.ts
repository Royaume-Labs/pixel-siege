import { blow, type ZombieSpec } from './zombie-spec.ts'

export const STANDARD_ZOMBIE: ZombieSpec = {
  label: 'Zombie',
  hp: 240,
  speed: 3.1,
  dmg: 10,
  radius: 0.46,
  height: 1.9,
  score: 100,
  col: 0x8a6a5a,
  col2: 0x4a4650,
  eye: 0xff3c2c,
  lore: {
    description:
      'L’infecté du royaume. Lent à réagir, jamais seul : il forme le gros de chaque vague.',
    behaviour: 'Marche droit sur le joueur et frappe au corps à corps.',
    abilities: ['Continue en rampant quand ses jambes sautent.'],
    resistances: [],
    spawn: 'Sort de terre. Quatre zombies sur cinq de chaque vague.',
    blows: {
      attack_claw_right: ['Griffe droite', 'Un coup de griffe du bras droit.'],
      attack_claw_left: ['Griffe gauche', 'Un coup de griffe du bras gauche.'],
      attack_double_claw: [
        'Double griffe',
        'Les deux bras s’abattent ensemble.',
      ],
      attack_bite: ['Morsure', 'Il se jette sur vous mâchoire ouverte.'],
      attack_headbutt: ['Coup de tête', 'Un coup de crâne sec.'],
    },
  },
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
