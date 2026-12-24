import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export interface LootContainerDefinition {
  /** Clip of the model that opens the container. */
  openAnimation: string
  openSeconds: number
  /** Where items lie, relative to the container. */
  slots: readonly { x: number; y: number; z: number }[]
}

export const LOOT_CONTAINERS: Readonly<
  Record<'chest', LootContainerDefinition>
> = deepFreeze({
  chest: {
    openAnimation: 'open',
    openSeconds: 0.6,
    slots: [{ x: 0, y: 0.45, z: 0 }],
  },
})
