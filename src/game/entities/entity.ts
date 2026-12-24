export interface Vector3Like {
  x: number
  y: number
  z: number
}

export interface EntityOptions {
  /** Identifier unique within a run, never zero. */
  id: number
  /** English discriminant (`player`, `enemy`...). */
  type: string
  position?: Vector3Like
}

/**
 * Root of every object that exists in the world.
 *
 * An entity only owns its identity, its position and its `alive` flag. Health,
 * collision shapes, weapons and AI belong to subclasses or components.
 */
export class Entity {
  declare alive: boolean
  declare position: Vector3Like
  declare type: string
  declare id: number
  constructor({ id, type, position = { x: 0, y: 0, z: 0 } }: EntityOptions) {
    if (!Number.isInteger(id) || id === 0) {
      throw new TypeError('Entity id must be a non-zero integer')
    }
    if (typeof type !== 'string' || type.length === 0) {
      throw new TypeError('Entity type must be a non-empty string')
    }

    this.id = id
    this.type = type
    this.position = { x: position.x, y: position.y, z: position.z }
    this.alive = true
  }
}
