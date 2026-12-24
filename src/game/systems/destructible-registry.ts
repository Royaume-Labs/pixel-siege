import {
  DESTRUCTIBLES,
  type DestructibleDefinition,
} from '../data/destructibles.ts'

/** Destructibility by structure definition id; nothing breaks by default. */
export class DestructibleRegistry {
  #definitions = new Map<string, DestructibleDefinition>()

  constructor(
    definitions: Readonly<
      Record<string, DestructibleDefinition>
    > = DESTRUCTIBLES,
  ) {
    for (const [id, definition] of Object.entries(definitions)) {
      this.register(id, definition)
    }
  }

  register(id: string, definition: DestructibleDefinition) {
    const { durability, resistance = 0, states = [] } = definition
    if (this.#definitions.has(id)) {
      throw new RangeError(`Destructible "${id}" is already registered`)
    }
    if (!(Number.isFinite(durability) && durability > 0)) {
      throw new RangeError(`Destructible "${id}": durability must be positive`)
    }
    if (!(resistance >= 0 && resistance < 1)) {
      throw new RangeError(`Destructible "${id}": resistance must be in [0, 1)`)
    }
    if (states.some((s, i) => !(s > (states[i - 1] ?? 0) && s < 1))) {
      throw new RangeError(
        `Destructible "${id}": states must ascend within (0, 1)`,
      )
    }
    this.#definitions.set(id, definition)
    return this
  }

  get(id: string) {
    return this.#definitions.get(id)
  }
}
