/**
 * Root of every object that exists in the world.
 *
 * An entity only owns its identity, its position and its `alive` flag. Health,
 * collision shapes, weapons and AI belong to subclasses or components.
 */
export class Entity {
  declare alive: any
  declare position: any
  declare type: any
  declare id: any
  /**
   * @param {object} options
   * @param {number} options.id Identifier unique within a run, never zero.
   * @param {string} options.type English discriminant (`player`, `enemy`...).
   * @param {{ x: number, y: number, z: number }} [options.position]
   */
  constructor({ id, type, position = { x: 0, y: 0, z: 0 } }: { id: number; type: string; position?: { x: number; y: number; z: number } }) {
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
