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
    this.#timer = this.definition.openSeconds
    this.state = animated ? 'opening' : 'open'
    return true
  }

  update(dt: number) {
    if (this.state !== 'opening') return
    this.#timer -= dt
    if (this.#timer <= 0) this.state = 'open'
  }

  empty() {
    if (this.state !== 'open') return false
    this.state = 'emptied'
    return true
  }
}
