import type { ShotFinish } from "@/types/shop"

/** The finishes of a shot, won in the crates of the shop: the colours a shot takes, and nothing else. */
export const SHOT_FINISHES: readonly ShotFinish[] = [
  { id: "ember", name: "Braise", rarity: "common" },
  { id: "bone", name: "Os", rarity: "common" },
  { id: "ink", name: "Encre", rarity: "common" },
  { id: "frost", name: "Givre", rarity: "rare" },
  { id: "blood", name: "Sang", rarity: "rare" },
  { id: "jade", name: "Jade", rarity: "rare" },
  { id: "gold", name: "Or", rarity: "epic" },
  { id: "water-lily", name: "Nénuphar", rarity: "epic" },
  { id: "brimstone", name: "Soufre", rarity: "epic" },
  { id: "aurora", name: "Aurore", rarity: "legendary" },
  { id: "storm", name: "Tempête", rarity: "legendary" },
  { id: "abyss", name: "Abîme", rarity: "legendary" },
]
