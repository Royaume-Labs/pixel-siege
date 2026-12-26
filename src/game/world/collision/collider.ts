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
}

export type ColliderConfig = ColliderBounds &
  Partial<Omit<ColliderData, keyof ColliderBounds>>

/**
 * A box that stops bodies and shots. It is purely logical: no mesh and no
 * reference to the scene.
 */
export class Collider implements ColliderData {
  readonly minx: number
  readonly maxx: number
  readonly miny: number
  readonly maxy: number
  readonly minz: number
  readonly maxz: number
  alive: boolean
  solid: boolean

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
    this.alive = config.alive ?? true
    this.solid = config.solid ?? true
  }
}
