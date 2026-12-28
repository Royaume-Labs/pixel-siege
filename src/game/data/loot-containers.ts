import { deepFreeze } from "@/shared/utils/deep-freeze"

export interface LootContainerDefinition {
  /** Clip of the model that opens the container. */
  openAnimation: string
  openSeconds: number
  /** Time the items stay in sight before they are taken. */
  revealSeconds: number
  /** Where items lie, relative to the container. */
  slots: readonly {
    x: number
    y: number
    z: number
  }[]
}

export const LOOT_CONTAINERS: Readonly<Record<"chest", LootContainerDefinition>> = deepFreeze({
  chest: {
    openAnimation: "opening",
    /** The length of the opening clip of the owner's chests. */
    openSeconds: 0.9,
    revealSeconds: 0.8,
    // The rim of the chests stands 0.63 m up: an item lies in it, its top in sight.
    slots: [{ x: 0, y: 0.5, z: 0 }],
  },
})
