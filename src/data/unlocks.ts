export type UnlockKind = "weapon" | "tune" | "difficulty" | "feature" | "class" | "quest"

export interface Unlock {
  level: number
  kind: UnlockKind
  name: string
}

/** What each level opens around the mock player, in the words of the unlock table. */
export const UNLOCKS: readonly Unlock[] = [
  { level: 10, kind: "class", name: "2ᵉ classe" },
  { level: 20, kind: "class", name: "3ᵉ classe" },
  { level: 25, kind: "quest", name: "Quête hebdomadaire" },
  { level: 26, kind: "weapon", name: "Pétoire" },
  { level: 27, kind: "weapon", name: "Katana" },
  { level: 28, kind: "weapon", name: "Détonateur" },
  { level: 29, kind: "weapon", name: "Arc-maître" },
  { level: 30, kind: "feature", name: "Mode Siège" },
  { level: 35, kind: "weapon", name: "Enclume" },
  { level: 40, kind: "feature", name: "4ᵉ mod" },
  { level: 45, kind: "quest", name: "4ᵉ quête par jour" },
  { level: 50, kind: "feature", name: "Prestige" },
]

export const nextUnlock = (level: number) => UNLOCKS.find((unlock) => unlock.level > level)
