import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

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

export const LOOT_CONTAINERS: Readonly<Record<'chest', LootContainerDefinition>> = deepFreeze({
  chest: {
    openAnimation: 'open',
    openSeconds: 0.6,
    revealSeconds: 0.8,
    slots: [{ x: 0, y: 0.3, z: 0 }],
  },
})
