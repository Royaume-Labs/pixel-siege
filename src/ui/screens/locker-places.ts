/* The two weapons of a class, how each is named; and the looks a weapon may wear. */
import type { SkinRarity } from "@/game/data/skins"

export type Place = "main" | "side"

export const PLACES: readonly {
  id: Place
  label: string
}[] = [
  { id: "main", label: "Arme principale" },
  { id: "side", label: "Arme de secours" },
]

export const PLACE_LABELS: Readonly<Record<Place, string>> = { main: "Arme principale", side: "Arme de secours" }

export type LookCategory = "skin" | "finish"

export const LOOKS: readonly {
  id: LookCategory
  label: string
}[] = [
  { id: "skin", label: "SKIN" },
  { id: "finish", label: "FINITION DE TIR" },
]

/** A look the player may wear: its name and its rarity. */
export interface Look {
  name: string
  rarity: SkinRarity
}
