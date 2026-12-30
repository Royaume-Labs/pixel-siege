import type { ProfileClass } from "@/ui/hooks/use-profile"

/** The level at which each slot of class opens, as the server holds it. */
export const SLOT_LEVELS: readonly number[] = [0, 10, 20]

export interface ClassChange {
  main?: {
    id: string
    rarity: number
  }
  side?: {
    id: string
    rarity: number
  }
}

export interface ClassBlockProps {
  /** Level of the player, which opens the slots. */
  level: number
  /** The last level is reached: the player may go prestigious. */
  ready?: boolean
  /** The three slots; an empty one is `null`. */
  classes: (ProfileClass | null)[]
  classSlot: number
  /** The weapons the level opens. */
  unlocked: readonly string[]
  onChooseSlot: (slot: number) => void
  onChangeWeapons: (change: ClassChange & { slot: number }) => void
  onPrestige: () => void
  /** Why the last change was refused, as the player reads it. */
  error?: string
}
