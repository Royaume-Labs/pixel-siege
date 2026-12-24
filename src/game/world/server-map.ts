/*
 * World generator of the browser: the map comes from the server. `load()`
 * downloads it, `generate()` hands it to the `World` of the next run.
 */
import { decodeMap } from './map-codec.ts'
import type { WorldGeneration, WorldGeneratorLike } from './world.ts'

export const MAP_ENDPOINT = '/api/map'

export class ServerMap implements WorldGeneratorLike {
  private pending: { seed: string; generation: WorldGeneration } | null = null
  private readonly request: typeof fetch

  constructor(request: typeof fetch = (...args) => fetch(...args)) {
    this.request = request
  }

  async load(seed: string): Promise<void> {
    const response = await this.request(
      `${MAP_ENDPOINT}?seed=${encodeURIComponent(seed)}`,
    )
    if (!response.ok) {
      throw new Error(`Map request failed with status ${response.status}`)
    }
    const generation = decodeMap(await response.arrayBuffer())
    this.pending = { seed, generation }
  }

  /** A run mutates its map, so each download is handed out once. */
  generate(seed: unknown): WorldGeneration {
    const { pending } = this
    if (!pending || pending.seed !== seed) {
      throw new Error(`Map "${String(seed)}" was not loaded`)
    }
    this.pending = null
    return pending.generation
  }
}
