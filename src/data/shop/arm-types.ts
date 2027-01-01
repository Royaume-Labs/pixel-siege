import { ARMS } from "@/data/shop/arms"

/** What a list of the arms of a type is called: the interface's own words, the game naming a type only as the category of a weapon. */
const LABELS: Readonly<Record<string, string>> = {
  "FUSIL D'ASSAUT": "Fusils d'assaut",
  MITRAILLETTE: "Mitraillettes",
  "FUSIL À POMPE": "Fusils à pompe",
  "FUSIL DE PRÉCISION": "Fusils de précision",
  MITRAILLEUSE: "Mitrailleuses",
  PISTOLET: "Pistolets",
  REVOLVER: "Revolvers",
  "LANCE-ROQUETTES": "Lance-roquettes",
  LANCEUR: "Lanceurs",
  ARBALÈTE: "Arbalètes",
  "CANON TESLA": "Canons Tesla",
  MÊLÉE: "Armes de mêlée",
  "CORPS À CORPS": "Corps à corps",
}

/** The types of the arms in the order they first come, and what a list of them is called; a type the catalogue has no name for is called as the game calls it. */
export const ARM_TYPES: Readonly<Record<string, string>> = Object.fromEntries(
  ARMS.flatMap(({ type }, at) => (ARMS.findIndex((arm) => arm.type === type) === at ? [[type, LABELS[type] ?? type]] : [])),
)
