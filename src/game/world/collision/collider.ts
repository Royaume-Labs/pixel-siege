/** The bounds of an axis-aligned box. */
export interface ColliderBounds {
  minx: number
  maxx: number
  miny: number
  maxy: number
  minz: number
  maxz: number
}

export interface ColliderData extends ColliderBounds {
  /** Takes part in the queries. */
  alive: boolean
  /** Stops a body. */
  solid: boolean
  /** Stops a shot as well: false for a limit nobody sees, which bodies alone respect. */
  projectile: boolean
}

export type ColliderConfig = ColliderBounds & Partial<Omit<ColliderData, keyof ColliderBounds>>

/** A box of a map that lives and dies on its own, as a door or a pane does. */
export interface LivingBox {
  alive: boolean
}

/**
 * A box that stops bodies and shots. It is purely logical: no mesh and no
 * reference to the scene. It may `follow` a box of the map, and live and die
 * with it.
 */
export class Collider implements ColliderData {
  readonly minx: number
  readonly maxx: number
  readonly miny: number
  readonly maxy: number
  readonly minz: number
  readonly maxz: number
  #alive: boolean
  #source: LivingBox | null = null
  solid: boolean
  projectile: boolean

  constructor(config: ColliderConfig) {
    const { minx, maxx, miny, maxy, minz, maxz } = config
    // A broken bound would let every query pass in silence.
    if (!(minx <= maxx && miny <= maxy && minz <= maxz)) {
      throw new RangeError(`Not a box: ${JSON.stringify(config)}`)
    }

    this.minx = minx
    this.maxx = maxx
    this.miny = miny
    this.maxy = maxy
    this.minz = minz
    this.maxz = maxz
    this.#alive = config.alive ?? true
    this.solid = config.solid ?? true
    this.projectile = config.projectile ?? true
  }

  /** Whether this box takes part in the queries: its own word, or that of the box it follows. */
  get alive(): boolean {
    return this.#source ? this.#source.alive : this.#alive
  }

  set alive(alive: boolean) {
    this.#source = null
    this.#alive = alive
  }

  /** Reads `alive` from `source` from now on. */
  follow(source: LivingBox): this {
    this.#source = source

    return this
  }
}
