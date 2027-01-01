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

const ARM_ICONS = "/assets/ui/weapons"

/** An item a crate gave, as it is said and drawn. */
export const crateItemOf = ({ kind, id, weapon }: CrateDrop): CrateItem => {
  if (kind === "skin") {
    const arm = weapon ? (ARMS.find((entry) => entry.id === weapon) as (typeof ARMS)[number]) : (ARMS[0] as (typeof ARMS)[number])
    return {
      name: skinOf(arm.model, id)?.name ?? id,
      kind: weapon ? `Skin de ${arm.name}` : "Skin pour toutes les armes",
      picture: skinFile(arm.model, id, "-icon"),
    }
  }
  if (kind === "piece") {
    const piece = pieceOf(id)
    return {
      name: piece?.name ?? id,
      kind: [piece ? SLOTS[piece.slot].label : "", piece?.collection.name.replace(/\s*\(.*\)$/, "")].filter(Boolean).join(" · "),
      layers: { [piece?.slot ?? "helmet"]: id } as SoldierLook,
    }
  }
  if (kind === "boost") return {
    name: BOOSTS[id as keyof typeof BOOSTS]?.name ?? id,
    kind: "Boost d'XP",
    picture: `/assets/pictures/boosts/${id}.png`,
  }
  const finish = SHOT_FINISHES.find((entry) => entry.id === id)
  return {
    name: finish?.name ?? id,
    kind: "Finition de tir",
    picture: `/assets/pictures/finishes/${id}.png`,
    layers: undefined,
  }
}

/** The picture of a weapon a crate shows a skin on, when the skin has none of its own. */
export const armPicture = (weapon: string) => `${ARM_ICONS}/${ARMS.find((arm) => arm.id === weapon)?.model ?? ARMS[0]?.model}.png`
