import type { LootContainerDefinition } from '@/game/data/loot-containers'
import type { SavedChest } from '@/shared/types/saved-run'

export type ContainerState = 'closed' | 'opening' | 'open' | 'emptied'

/** `closed` → `opening` → `open` → `emptied`, never backwards. */
export class LootContainer {
  state: ContainerState = 'closed'
  #timer = 0
  readonly definition: LootContainerDefinition

  constructor(definition: LootContainerDefinition) {
    this.definition = definition
  }

  /** Without its animation the container is open at once. */
  open(animated: boolean) {
    if (this.state !== 'closed') return false

    const { openSeconds, revealSeconds } = this.definition
    this.#timer = animated ? openSeconds : revealSeconds
    this.state = animated ? 'opening' : 'open'
    return true
  }

  update(dt: number) {
    if (this.state !== 'opening' && this.state !== 'open') return

    this.#timer -= dt

    if (this.state === 'opening' && this.#timer <= 0) {
      this.state = 'open'
      this.#timer = this.definition.revealSeconds
    }
  }

  /** Only once the items have been in sight long enough. */
  empty() {
    if (this.state !== 'open' || this.#timer > 0) return false

    this.state = 'emptied'
    return true
  }

  /** The state and what is left of its clock, for a save. */
  save(): Pick<SavedChest, 'state' | 'left'> {
    return {
      state: this.state,
      left: Math.max(0, this.#timer),
    }
  }

  /** Take it up where a save left it: an opening goes on, and a content shown is granted in time. */
  restore({ state, left }: Pick<SavedChest, 'state' | 'left'>) {
    this.state = state
    this.#timer = left
  }
}
