import { blow } from "@/data/bestiary/zombie-spec"
import type { ZombieSpec } from "@/types/bestiary"

export const STANDARD_ZOMBIE: ZombieSpec = {
  hp: 240,
  speed: 3.1,
  dmg: 10,
  radius: 0.46,
  score: 100,
  lore: {
    description: "L’infecté du royaume. Lent à réagir, jamais seul : il forme le gros de chaque vague.",
    behaviour: "Marche droit sur le joueur et frappe au corps à corps.",
    abilities: ["Continue en rampant quand ses jambes sautent."],
    resistances: [],
    spawn: "Sort de terre. Quatre zombies sur cinq de chaque vague.",
    blows: {
      attack_claw_right: ["Griffe droite", "Un coup de griffe du bras droit."],
      attack_claw_left: ["Griffe gauche", "Un coup de griffe du bras gauche."],
      attack_double_claw: ["Double griffe", "Les deux bras s’abattent ensemble."],
      attack_bite: ["Morsure", "Il se jette sur vous mâchoire ouverte."],
      attack_headbutt: ["Coup de tête", "Un coup de crâne sec."],
    },
  },
  attacks: [
    blow("attack_claw_right", 1.15),
    blow("attack_claw_left", 1.15),
    blow("attack_double_claw", 1.35, { damage: 1.4, push: 1 }),
    blow("attack_bite", 1.3, { damage: 1.2, push: 0 }),
    blow("attack_headbutt", 1.05),
  ],
}
