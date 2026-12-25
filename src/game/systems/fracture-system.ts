/*
 * Buildings coming apart: a blast carves a hole or shears off the top, what
 * loses its support falls with it, and what holds stays standing. A wrecked
 * building is a set of cells; the render layer draws them and drops the rest.
 * No random draw: every machine of a session wrecks the same way.
 */
import { Collider } from '../world/collision/collider.ts'

export const FRACTURE_EVENTS = Object.freeze({
  /** `{ id, kept, fallen, x, y, z }`: a building was broken by a blast. */
  FRACTURED: 'building-fractured',
})

/** Largest side of a cell. */
const CELL = 2
/** Sideways steps a part may stick out from what carries it. */
const MAX_SPAN = 3
const TOUCH = 0.05
/** Side of the buckets that find the neighbours of a cell. */
const BUCKET = 4
/** A cell this close above the ground rests on it. */
const FOOTING = 0.45

export interface Cell {
  minx: number
  maxx: number
  miny: number
  maxy: number
  minz: number
  maxz: number
  kind: string
}

export interface Damage {
  /** Everything this close to the blast goes. */
  carve: number
  /** Everything higher than this above the ground is sheared off. */
  above?: number
}

export interface Fracture {
  id: string
  kept: readonly Cell[]
  fallen: readonly Cell[]
  x: number
  y: number
  z: number
}

export interface FractureWorld {
  heightAt(x: number, z: number): number
  addCollider(collider: Collider): boolean
  removeCollider(collider: Collider): boolean
  removeStructure(structure: never): boolean
}

export interface FractureStructure {
  id: string
  colliders: readonly Collider[]
}

interface Wreck {
  cells: Map<Cell, Collider>
}

/** Cut every box into cells no larger than `CELL`. */
export function cellsOf(boxes: readonly Cell[]): Cell[] {
  const cells: Cell[] = []
  const cuts = (from: number, to: number) => {
    const count = Math.max(1, Math.round((to - from) / CELL))
    const size = (to - from) / count
    return Array.from({ length: count }, (_, i) => [
      from + i * size,
      from + (i + 1) * size,
    ])
  }
  for (const box of boxes) {
    for (const [minx, maxx] of cuts(box.minx, box.maxx)) {
      for (const [miny, maxy] of cuts(box.miny, box.maxy)) {
        for (const [minz, maxz] of cuts(box.minz, box.maxz)) {
          const { kind } = box
          cells.push({ minx, maxx, miny, maxy, minz, maxz, kind })
        }
      }
    }
  }
  return cells
}

/** Whether two cells share part of a face: a corner carries nothing. */
function touches(a: Cell, b: Cell) {
  const overlap = [
    Math.min(a.maxx, b.maxx) - Math.max(a.minx, b.minx),
    Math.min(a.maxy, b.maxy) - Math.max(a.miny, b.miny),
    Math.min(a.maxz, b.maxz) - Math.max(a.minz, b.minz),
  ]
  return (
    overlap.every((length) => length >= -TOUCH) &&
    overlap.filter((length) => length > TOUCH).length >= 2
  )
}

/**
 * The cells that still hold: those on the ground, what stands on them, and
 * what sticks out or hangs no further than `MAX_SPAN` allows.
 */
export function supported(
  cells: readonly Cell[],
  heightAt: (x: number, z: number) => number,
): Set<Cell> {
  const buckets = new Map<string, Cell[]>()
  const keys = (cell: Cell) => {
    const found: string[] = []
    const span = (from: number, to: number) => [
      Math.floor((from - TOUCH) / BUCKET),
      Math.floor((to + TOUCH) / BUCKET),
    ]
    const [x0, x1] = span(cell.minx, cell.maxx)
    const [z0, z1] = span(cell.minz, cell.maxz)
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) found.push(`${x}:${z}`)
    }
    return found
  }
  for (const cell of cells) {
    for (const key of keys(cell)) {
      const bucket = buckets.get(key)
      if (bucket) bucket.push(cell)
      else buckets.set(key, [cell])
    }
  }

  const cost = new Map<Cell, number>()
  /** Cells to visit, by the steps it took to reach them. */
  const queues: Cell[][] = Array.from({ length: MAX_SPAN + 1 }, () => [])
  const reach = (cell: Cell, steps: number) => {
    if (steps > MAX_SPAN || steps >= (cost.get(cell) ?? Infinity)) return
    cost.set(cell, steps)
    queues[steps].push(cell)
  }
  for (const cell of cells) {
    const x = (cell.minx + cell.maxx) / 2
    const z = (cell.minz + cell.maxz) / 2
    if (cell.miny <= heightAt(x, z) + FOOTING) reach(cell, 0)
  }
  for (let steps = 0; steps <= MAX_SPAN; steps++) {
    // The queue grows while it is read: stacked cells cost nothing.
    for (let i = 0; i < queues[steps].length; i++) {
      const cell = queues[steps][i]
      if (cost.get(cell) !== steps) continue
      for (const key of keys(cell)) {
        for (const next of buckets.get(key)!) {
          if (!touches(cell, next)) continue
          const onTop = next.miny >= cell.maxy - TOUCH
          const under = next.maxy <= cell.miny + TOUCH
          reach(next, steps + (onTop ? 0 : under ? 2 : 1))
        }
      }
    }
  }
  return new Set(cost.keys())
}

export class FractureSystem {
  #world: FractureWorld
  #events: { emit(name: string, payload: unknown): void }
  #wrecks = new Map<string, Wreck>()

  constructor(
    world: FractureWorld,
    events: { emit(name: string, payload: unknown): void },
  ) {
    this.#world = world
    this.#events = events
  }

  /** Whether that building stands as cells. */
  has(id: string) {
    return this.#wrecks.has(id)
  }

  /**
   * Break a standing building.
   *
   * @returns False when the blast leaves it untouched.
   */
  hit(
    structure: FractureStructure,
    x: number,
    y: number,
    z: number,
    damage: Damage,
  ): boolean {
    const cells = cellsOf(structure.colliders as readonly Cell[])
    const split = this.#split(cells, x, y, z, damage)
    if (!split) return false
    const wreck: Wreck = { cells: new Map() }
    this.#wrecks.set(structure.id, wreck)
    for (const collider of structure.colliders) collider.alive = false
    this.#world.removeStructure(structure as never)
    for (const cell of split.kept) wreck.cells.set(cell, this.#solid(cell))
    this.#tell(structure.id, split, x, y, z)
    return true
  }

  /** Break further every wreck the blast reaches. */
  again(x: number, y: number, z: number, damage: Damage) {
    for (const [id, wreck] of this.#wrecks) {
      const split = this.#split([...wreck.cells.keys()], x, y, z, damage)
      if (!split) continue
      for (const cell of split.fallen) {
        this.#world.removeCollider(wreck.cells.get(cell)!)
        wreck.cells.delete(cell)
      }
      this.#tell(id, split, x, y, z)
    }
  }

  #split(
    cells: readonly Cell[],
    x: number,
    y: number,
    z: number,
    { carve, above = Infinity }: Damage,
  ) {
    const heightAt = (at: number, to: number) => this.#world.heightAt(at, to)
    const spared = cells.filter((cell) => {
      const away = Math.hypot(
        (cell.minx + cell.maxx) / 2 - x,
        (cell.miny + cell.maxy) / 2 - y,
        (cell.minz + cell.maxz) / 2 - z,
      )
      const ground = heightAt(
        (cell.minx + cell.maxx) / 2,
        (cell.minz + cell.maxz) / 2,
      )
      return away > carve && cell.miny < ground + above
    })
    if (spared.length === cells.length) return null
    const holds = supported(spared, heightAt)
    return {
      kept: spared.filter((cell) => holds.has(cell)),
      fallen: cells.filter((cell) => !holds.has(cell)),
    }
  }

  #solid({ kind, ...bounds }: Cell) {
    const collider = new Collider({ ...bounds, kind, map: kind === 'wall' })
    this.#world.addCollider(collider)
    return collider
  }

  #tell(
    id: string,
    split: { kept: Cell[]; fallen: Cell[] },
    x: number,
    y: number,
    z: number,
  ) {
    this.#events.emit(FRACTURE_EVENTS.FRACTURED, { id, ...split, x, y, z })
  }
}
