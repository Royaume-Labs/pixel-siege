import { blow } from "@/data/bestiary/zombie-spec"
import type { ZombieSpec } from "@/types/bestiary"

export const GOLD_ZOMBIE: ZombieSpec = {
  hp: 560,
  speed: 3.4,
  dmg: 16,
  radius: 0.5,
  score: 500,
  heavy: true,
  lore: {
    description: "Une carcasse couverte d’or, arrachée aux réserves du royaume. Sa carcasse pèse plus lourd que la plupart des infectés.",
    behaviour: "Marche droit sur le joueur et frappe au corps à corps, avec des coups plus lourds que ceux du zombie de base.",
    abilities: ["Frappe plus fort que le zombie de base."],
    resistances: [],
    spawn: "Sort de terre toutes les 10 vagues, un seul exemplaire à la fois.",
    blows: {
      attack_claw_right: ["Griffe droite", "Un coup de griffe du bras droit, plus lourd que celui du zombie de base."],
      attack_claw_left: ["Griffe gauche", "Un coup de griffe du bras gauche, plus lourd que celui du zombie de base."],
      attack_double_claw: ["Double griffe", "Les deux bras s’abattent ensemble, avec plus de force."],
      attack_bite: ["Morsure", "Une morsure appuyée, mâchoire ouverte."],
      attack_headbutt: ["Coup de tête", "Un coup de crâne sec, renforcé par la carapace dorée."],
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
