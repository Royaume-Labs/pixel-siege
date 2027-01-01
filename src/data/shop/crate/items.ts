import { boostPicture } from "@/game/data/boost-pictures"
import { finishPicture } from "@/game/data/finish-pictures"
import { armIcon } from "@/game/data/kingdom-arms"
import { BOOSTS } from "@/data/boosts"
import { ARMS } from "@/data/shop/arms"
import { SHOT_FINISHES } from "@/data/shop/finishes"
import { skinFile, skinOf } from "@/data/shop/skin-offers"
import { SLOTS, pieceOf } from "@/data/wardrobe"
import type { CrateDrop } from "@/types/shop"
import type { SoldierLook } from "@/types/wardrobe"

export interface CrateItem {
  name: string
  /** What it is, as the player reads it: a skin of a weapon, a piece of the soldier, a boost, a finish. */
  kind: string
  /** Its picture when it has one of its own; a piece is drawn in layers over the bare soldier. */
  picture?: string
  layers?: SoldierLook
}

/** A skin of a weapon, or one for every weapon shown as the first arm of the kingdom wears it. */
const skinItem = ({ id, weapon }: CrateDrop): CrateItem => {
  const arm = weapon ? ARMS.find((entry) => entry.id === weapon) : undefined
  const model = arm?.model ?? ARMS[0].model
  return { name: skinOf(model, id)?.name ?? id, kind: arm ? `Skin de ${arm.name}` : "Skin pour toutes les armes", picture: skinFile(model, id, "-icon") }
}

/** A piece of the soldier, said by its slot and its collection, drawn on the soldier of its slot. */
const pieceItem = ({ id }: CrateDrop): CrateItem => {
  const piece = pieceOf(id)
  const collection = piece?.collection.name.replace(/\s*\(.*\)$/, "")
  const kind = [piece ? SLOTS[piece.slot].label : "", collection ?? ""].filter(Boolean).join(" · ")
  if (!piece) return { name: id, kind }
  return { name: piece.name, kind, layers: { [piece.slot]: id } }
}

/** A boost of XP: its picture is the game's, where the delivery brought one. */
const boostItem = ({ id }: CrateDrop): CrateItem => {
  const picture = boostPicture(id)
  return { name: Object.values(BOOSTS).find((boost) => boost.id === id)?.name ?? id, kind: "Boost d'XP", ...(picture ? { picture } : {}) }
}

/** A finish of shot: its picture is the game's, where the delivery brought one. */
const finishItem = ({ id }: CrateDrop): CrateItem => {
  const picture = finishPicture(id)
  return { name: SHOT_FINISHES.find((entry) => entry.id === id)?.name ?? id, kind: "Finition de tir", ...(picture ? { picture } : {}) }
}

/** An item a crate gave, as it is said and drawn. */
export const crateItemOf = (drop: CrateDrop): CrateItem => {
  if (drop.kind === "skin") return skinItem(drop)
  if (drop.kind === "piece") return pieceItem(drop)
  if (drop.kind === "boost") return boostItem(drop)
  return finishItem(drop)
}

/** The picture of a weapon a crate shows a skin on, when the skin has none of its own. */
export const armPicture = (weapon: string) => armIcon(ARMS.find((arm) => arm.id === weapon)?.model ?? ARMS[0].model)
