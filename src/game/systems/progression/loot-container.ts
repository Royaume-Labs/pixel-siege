import type { LootContainerDefinition } from '../../data/loot-containers.ts'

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
}
