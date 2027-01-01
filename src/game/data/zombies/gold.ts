import { STANDARD_ZOMBIE } from "@/game/data/zombies/standard"
import type { ZombieSpec } from "@/game/data/zombies/zombie-spec"

/** The kind of the gilded body. */
export const GOLD_ZOMBIE_KIND = "zombie-gold"

/**
 * The gilded body of the treasury: only one stands up in a wave that carries
 * one, and it hits harder than the zombie it was cast from.
 */
export const GOLD_ZOMBIE: ZombieSpec = {
  ...STANDARD_ZOMBIE,
  label: "Zombie en Or",
  hp: 560,
  speed: 3.4,
  dmg: 16,
  radius: 0.5,
  height: 1.95,
  score: 500,
  heavy: true,
  col: 0xffd447,
  eye: 0xff3c2c,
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
}
