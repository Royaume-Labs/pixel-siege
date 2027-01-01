/*
 * The way to a player through the map, for the zombies that cannot see them: a
 * flow field on a lattice of one metre over the map. From the cell the player
 * stands in, a breadth-first search spreads over the cells a body fits in and
 * the ways between them, as the walls, the furniture, the doors and the steps
 * of the map allow, and every cell reached remembers the way back. The search
 * runs again when the player changes cell, never per frame; the cells and
 * their ways are measured once each, on demand, and every array is made
 * beforehand.
 */
import { GRID_HALF } from "@/game/world/royaume/config"
import type { ColliderBox } from "@/game/world/royaume/colliders"
import { heightAt, isWalkable, kindAt } from "@/game/world/royaume/grid"
import { turned } from "@/game/world/royaume/model-data"
import type { MovingBox } from "@/game/world/map-definition"
import type { Point } from "@/game/world/world-constants"

/** Room a zombie needs: its radius, what it climbs without a jump, and how tall it stands. */
const RADIUS = 0.4
const STEP = 0.5
const HEAD = 2.2
/** Rise of the ground from one cell to the next that a body climbs. */
const RISE = 1.1
/** The side of a cell of the lattice, in metres. */
const UNIT = 1
const CELLS = (2 * GRID_HALF) / UNIT
/** Cells the field reaches on every side of the player's: 96 m, past what a zombie sees. */
export const REACH = 96
/** Side of the window the field covers, in cells. */
const SIDE = 2 * REACH + 1
/** How far past the edge of a cell the way sends a body: clear of the line between two cells. */
const CROSS = 1.25
/** How far behind a door, on either side, the ground must take a body too: clear of the wall it stands in. */
const BEYOND = 0.75
/** Cells a search must reach for the field to be trusted: a room or a street, not a closet the furniture shuts. */
const FLOW = 48
/** Searches a frame carries: past them a player who changed cell keeps the field of their last cell a frame longer, which leads a metre off. */
const PER_FRAME = 2

/** The eight ways out of a cell: north, east, south, west, then the corners. */
const DX = [0, 1, 0, -1, 1, 1, -1, -1]
const DZ = [-1, 0, 1, 0, -1, 1, 1, -1]
/** The way back, from the cell reached to the one it was reached from. */
const BACK = [2, 3, 0, 1, 6, 7, 4, 5]
/** Either side of a corner, as the two edges it cuts across. */
const EDGE_X = [1, 1, 3, 3]
const EDGE_Z = [0, 2, 2, 0]
/** The way from a cell to one next to it, by the sign of their difference: `x + 1` then `z + 1`, three by three. */
const WAYS = [7, 0, 4, 3, -1, 1, 6, 2, 5]

/** A way in the window: `-1` where the player stands, `UNMEASURED` where the field does not reach. */
const UNMEASURED = -127

/** What one byte keeps of a cell: its north and west edges and its north-west corner, two bits each. */
const NORTH = 2
const WEST = 4
const CORNER = 6
const DONE = 1
const OPEN = 2

/** What the field needs of the map: what stops a body, the gates that shut a way until they open, and the doors a body pushes open. */
export interface FieldSources {
  colliders: readonly ColliderBox[]
  gates: readonly { box: MovingBox }[]
  doors: readonly {
    x: number
    y: number
    z: number
    turn: number
    w: number
  }[]
}

/** A door as the field crosses it: the cells on either side, and the point to walk through. */
interface Door {
  to: [number, number]
  x: number
  z: number
}

/** The way back to one player, over the window around their cell: made once for them, searched again when they change cell. */
interface Flow {
  /** The map cell of the north-west corner of the window. */
  ox: number
  oz: number
  cell: number
  /** The epoch of the gates the field was searched at. */
  epoch: number
  /** Whether the search reached too little to be trusted: the map is not modelled where the player stands. */
  blind: boolean
  /** Per cell of the window, the way out toward the player. */
  way: Int8Array
  queue: Int32Array
}

const at = (ix: number, iz: number) => iz * CELLS + ix
const cellOf = (value: number) => Math.floor((value + GRID_HALF) / UNIT)
const middle = (cell: number) => (cell + 0.5) * UNIT - GRID_HALF
/** Side of a bucket of the colliders, in metres: four cells, so that a query reads a handful of boxes. */
const BUCKET = 4
const BUCKETS = (2 * GRID_HALF) / BUCKET
const bucketOf = (value: number) => Math.min(BUCKETS - 1, Math.max(0, Math.floor((value + GRID_HALF) / BUCKET)))

export class DirectionField {
  /** Searches run since the field was made: one per change of cell of a player, and one per gate that shut or opened. */
  searches = 0
  readonly #boxes: readonly ColliderBox[]
  readonly #gates: readonly { box: MovingBox }[]
  /** The boxes of every bucket, one range of `#items` each: found by counting, read without a search. */
  readonly #starts: Int32Array
  readonly #items: Int32Array
  /** The boxes of the query of the moment, each once: a list and a mark per box, reused. */
  readonly #found = new Int32Array(1024)
  readonly #mark: Uint32Array
  #stamp = 0
  /** What is known of every cell, as the four keepings above: a byte whose ground is not `DONE` was never asked. */
  readonly #cells: Uint8Array
  /** The cells the shut gates stand on, marked with the stamp of the search of the moment: nothing is kept of a way measured through them. */
  readonly #shutCells = new Uint8Array(CELLS * CELLS)
  #shutStamp = 1
  /** The doors, by the cell they stand in: the lattice crosses a door only through them; `#hasDoors` says which cells have some without a lookup. */
  readonly #doors = new Map<number, Door[]>()
  readonly #hasDoors = new Uint8Array(CELLS * CELLS)
  /** The cells a door stands in: gone through, never walked past. */
  readonly #doorway = new Uint8Array(CELLS * CELLS)
  readonly #flows = new WeakMap<Point, Flow>()
  /** The gates as they last stood, and the epoch of the search: a gate that shuts or opens makes every field anew. */
  #shut = -1
  #epoch = 0
  /** Searches left in the frame of the moment. */
  #left = PER_FRAME

  constructor({ colliders, gates, doors }: FieldSources) {
    this.#boxes = colliders
    this.#gates = gates
    this.#mark = new Uint32Array(colliders.length)
    this.#cells = new Uint8Array(CELLS * CELLS)
    const { starts, items } = bucketed(colliders)

    this.#starts = starts
    this.#items = items
    for (let k = 0; k < doors.length; k++) this.#layDoor(doors[k]!)
  }

  /**
   * The way toward `target` for a body at `(x, z)`, as a unit vector in `out`;
   * `false` when the field has no way there: the body stands where the player
   * does, out of the field's reach, or behind what nobody walks through.
   */
  directionAt(x: number, z: number, target: Readonly<Point>, out: Point): boolean {
    const flow = this.#flow(target)
    const wx = cellOf(x) - flow.ox
    const wz = cellOf(z) - flow.oz

    if (flow.blind || wx < 0 || wz < 0 || wx >= SIDE || wz >= SIDE) return false

    const way = flow.way[wz * SIDE + wx]!

    if (way < 0) return false

    // Where the way crosses to the next cell: the middle of the edge between the two, a little past it.
    const ix = wx + flow.ox
    const iz = wz + flow.oz
    const jx = ix + DX[way]!
    const jz = iz + DZ[way]!
    let px = middle(ix) + DX[way]! * CROSS
    let pz = middle(iz) + DZ[way]! * CROSS
    // Through a door, by the door: a little past it, towards the next cell.
    const doors = this.#doors.get(at(ix, iz))

    if (doors) {
      for (let k = 0; k < doors.length; k++) {
        const door = doors[k]!

        if (door.to[0] === jx && door.to[1] === jz) {
          px = door.x + DX[way]! * CROSS
          pz = door.z + DZ[way]! * CROSS
        }
      }
    }

    const length = Math.hypot(px - x, pz - z) || 1
    out.x = (px - x) / length
    out.z = (pz - z) / length

    return true
  }

  /**
   * Whether a body at `(x, z)` can walk to `target` as the field knows the
   * map: on a cell the field reached from theirs. `false` beyond its reach;
   * `true` all over a field that knows nothing, which is no reason to move
   * anybody.
   */
  reaches(x: number, z: number, target: Readonly<Point>): boolean {
    const flow = this.#flow(target)

    if (flow.blind) return true

    const wx = cellOf(x) - flow.ox
    const wz = cellOf(z) - flow.oz

    return wx < 0 || wz < 0 || wx >= SIDE || wz >= SIDE ? false : flow.way[wz * SIDE + wx] !== UNMEASURED
  }

  /** Measures the cells around where a player stands, before the first zombie asks: the search of the moment is then next to nothing. */
  prepare(target: Point) {
    this.#flow(target)
  }

  /** Whether the field knows the ways around `target`: `false` where they stand in a place it cannot get out of, a room the furniture shuts. */
  knows(target: Readonly<Point>): boolean {
    return !this.#flow(target).blind
  }

  /** Opens a frame: the searches it carries are whole again. A frame without it searches nothing past the first two. */
  frame() {
    this.#left = PER_FRAME
  }

  /** The field of a player, searched again when they left the cell it was searched from, or when a gate shut or opened; at most `PER_FRAME` a frame. */
  #flow(target: Point): Flow {
    let flow = this.#flows.get(target)

    if (!flow) {
      flow = { ox: 0, oz: 0, cell: -1, epoch: -1, blind: true, way: new Int8Array(SIDE * SIDE), queue: new Int32Array(SIDE * SIDE) }
      this.#flows.set(target, flow)
    }

    // Every gate counts as one bit: any change reopens the ways it closed.
    let shut = 0

    for (let g = 0; g < this.#gates.length; g++) shut = shut * 2 + (this.#gates[g]!.box.alive ? 1 : 0)
    if (shut !== this.#shut) {
      this.#shut = shut
      this.#epoch++
    }

    const tx = cellOf(target.x)
    const tz = cellOf(target.z)
    const cell = at(tx, tz)

    if (cell === flow.cell && flow.epoch === this.#epoch) return flow
    // The frame has searched enough: the field of the last cell serves this frame, a metre off at most.
    if (flow.cell >= 0 && this.#left === 0) return flow

    if (this.#left > 0) this.#left--
    this.#search(flow, tx, tz, cell)

    return flow
  }

  /**
   * The search from the player's cell over the window around it. A cell the
   * walls or the furniture close on every side sends the field from the open
   * cell next to it instead: the ways then end beside the player, and the
   * straight chase does the rest. A field that reaches nothing that way knows
   * nothing, and says so.
   */
  #search(flow: Flow, tx: number, tz: number, cell: number) {
    this.searches++
    flow.cell = cell
    flow.epoch = this.#epoch
    flow.ox = tx - REACH
    flow.oz = tz - REACH

    let reached = this.#spread(flow, tx, tz, cell)

    if (reached < FLOW) {
      let best = reached
      let open = -1

      for (let d = 0; d < DX.length; d++) {
        const jx = tx + DX[d]!
        const jz = tz + DZ[d]!

        if (jx < 0 || jz < 0 || jx >= CELLS || jz >= CELLS || !this.#fits(jx, jz)) continue
        const found = this.#spread(flow, tx, tz, at(jx, jz))

        if (found > best) {
          best = found
          open = at(jx, jz)
        }
      }
      if (open >= 0 && best >= FLOW) reached = this.#spread(flow, tx, tz, open)
    }
    flow.blind = reached < FLOW
  }

  /** The breadth-first search from `source` over the window around the player's cell; says how many cells it reached. */
  #spread(flow: Flow, tx: number, tz: number, source: number): number {
    const x0 = tx - REACH
    const z0 = tz - REACH
    const { way, queue } = flow

    way.fill(UNMEASURED)

    this.#closeGates()
    let head = 0
    let tail = 0

    way[(Math.floor(source / CELLS) - z0) * SIDE + ((source % CELLS) - x0)] = -1
    queue[tail++] = source

    while (head < tail) {
      const i = queue[head++]!
      const ix = i % CELLS
      const iz = (i - ix) / CELLS

      // A door's cell is left through the door alone.
      if (!this.#doorway[i])
        for (let d = 0; d < 8; d++) {
          const jx = ix + DX[d]!
          const jz = iz + DZ[d]!

          if (Math.abs(jx - tx) > REACH || Math.abs(jz - tz) > REACH) continue

          const w = (jz - z0) * SIDE + (jx - x0)

          if (way[w] !== UNMEASURED || !this.#open(ix, iz, d)) continue

          way[w] = BACK[d]!
          queue[tail++] = at(jx, jz)
        }

      // A door in the cell: the ways through it, to the cells on either side.
      if (!this.#hasDoors[i]) continue

      const doors = this.#doors.get(i)!

      for (let k = 0; k < doors.length; k++) {
        const { to } = doors[k]!
        const w = (to[1] - z0) * SIDE + (to[0] - x0)

        if (way[w] !== UNMEASURED || Math.abs(to[0] - tx) > REACH || Math.abs(to[1] - tz) > REACH) continue
        // A shut gate stands over the far side of the door: no way through it.
        if (this.#isShut(at(to[0], to[1]))) continue

        // The way back, from that cell through the door.
        way[w] = WAYS[Math.sign(ix - to[0]) + 1 + (Math.sign(iz - to[1]) + 1) * 3]!
        queue[tail++] = at(to[0], to[1])
      }
    }

    return tail
  }

  /** Whether a body passes from a cell to its neighbour the `d` way: across their edge, or over their corner without cutting it. */
  #open(ix: number, iz: number, d: number): boolean {
    if (d < 4) return this.#edge(ix, iz, d)

    // Every corner is kept with the cell it is the north-west corner of.
    const kx = ix + (d === 4 || d === 5 ? 1 : 0)
    const kz = iz + (d === 5 || d === 6 ? 1 : 0)
    const k = at(kx, kz)
    const kept = (this.#cells[k]! >> CORNER) & 3

    if (kept & DONE) return Boolean(kept & OPEN)

    // Both sides of the corner are ways, and the corner itself takes a body.
    const open =
      this.#edge(ix, iz, EDGE_X[d - 4]!) &&
      this.#edge(ix, iz, EDGE_Z[d - 4]!) &&
      this.#clears(middle(kx) - UNIT / 2, middle(kz) - UNIT / 2, Math.min(heightAt(middle(ix), middle(iz)), heightAt(middle(ix + DX[d]!), middle(iz + DZ[d]!))))

    // Nothing is kept of a corner measured while a gate shuts a cell next to it.
    if (!this.#isShut(k)) this.#cells[k] = (this.#cells[k]! & ~(3 << CORNER)) | ((DONE | (open ? OPEN : 0)) << CORNER)

    return open
  }

  /**
   * The edge a cell shares with its neighbour the `d` way, kept with the
   * cell on its north or west side: a way when a body stands at the middle
   * of both cells, the ground steps no higher than it climbs, and the body
   * fits on the edge itself. Measured once, unless a gate shuts one of the
   * two cells meanwhile.
   */
  #edge(ix: number, iz: number, d: number): boolean {
    const ax = ix + (d === 1 ? 1 : 0)
    const az = iz + (d === 2 ? 1 : 0)
    const shift = d === 0 || d === 2 ? NORTH : WEST
    const keptAt = at(ax, az)
    const cell = this.#cells[keptAt]!
    const kept = (cell >> shift) & 3

    if (kept & DONE) return Boolean(kept & OPEN)

    const jx = ix + DX[d]!
    const jz = iz + DZ[d]!
    const here = heightAt(middle(ix), middle(iz))
    const there = heightAt(middle(jx), middle(jz))
    const open =
      this.#fits(ix, iz) &&
      this.#fits(jx, jz) &&
      Math.abs(here - there) <= RISE &&
      this.#clears(middle(ix) + DX[d]! * (UNIT / 2), middle(iz) + DZ[d]! * (UNIT / 2), Math.min(here, there))

    if (!this.#isShut(at(ix, iz)) && !this.#isShut(at(jx, jz))) this.#cells[keptAt] =
      (this.#cells[keptAt]! & ~(3 << shift)) | ((DONE | (open ? OPEN : 0)) << shift)

    return open
  }

  /** Whether a body stands at the middle of a cell, over ground one walks and outside any shut gate; measured once. */
  #fits(ix: number, iz: number): boolean {
    const i = at(ix, iz)

    if (this.#isShut(i)) return false

    const cell = this.#cells[i]!

    if (cell & DONE) return Boolean(cell & OPEN)

    const x = middle(ix)
    const z = middle(iz)
    const open = isWalkable(kindAt(x, z)) && this.#clears(x, z, heightAt(x, z))

    this.#cells[i] = (cell & ~(DONE | OPEN)) | DONE | (open ? OPEN : 0)

    return open
  }

  #isShut(cell: number): boolean {
    return this.#shutCells[cell] === this.#shutStamp
  }

  /**
   * A door as the lattice crosses it. The doorway is measured where it
   * stands, not where the lattice puts its cell: nothing in it, and nothing
   * right behind it on either side, or a door the furniture stands against
   * would be a way. Its cell then takes a body through the door only, and
   * the first cell on either side whose middle takes one is linked to it.
   */
  #layDoor(door: { x: number; y: number; z: number; turn: number; w: number }) {
    const [a, b] = turned(door.w / 2, 0, door.turn)
    const [nx, nz] = turned(0, 1, door.turn)
    const x = door.x + a
    const z = door.z + b
    const cx = cellOf(x)
    const cz = cellOf(z)
    const { y } = door

    if (!this.#clears(x, z, y) || !this.#clears(x + nx * BEYOND, z + nz * BEYOND, y) || !this.#clears(x - nx * BEYOND, z - nz * BEYOND, y)) return

    const cell = at(cx, cz)
    const links: Door[] = []

    for (const side of [-1, 1]) {
      // The first cell on that side whose middle takes a body, on the floor of the door, two metres out at most.
      for (let far = UNIT; far <= 2 * UNIT; far += UNIT / 2) {
        const jx = cellOf(x + nx * far * side)
        const jz = cellOf(z + nz * far * side)

        if ((jx === cx && jz === cz) || Math.abs(heightAt(middle(jx), middle(jz)) - y) > RISE) continue
        if (!this.#fits(jx, jz)) continue
        if (links.some((link) => link.to[0] === jx && link.to[1] === jz)) break

        links.push({
          to: [jx, jz],
          x,
          z,
        })
        // The way back, from that cell through the door.
        this.#doors.set(at(jx, jz), [
          ...(this.#doors.get(at(jx, jz)) ?? []),
          {
            to: [cx, cz],
            x,
            z,
          },
        ])
        this.#hasDoors[at(jx, jz)] = 1
        break
      }
    }
    if (!links.length) return

    // The door's own cell takes a body at the door, whatever the wall around it: it is gone through, never walked past.
    this.#cells[cell] = (this.#cells[cell]! & ~(DONE | OPEN)) | DONE | OPEN
    this.#doors.set(cell, links)
    this.#hasDoors[cell] = 1
    this.#doorway[cell] = 1
  }

  /** Whether a body standing at `(x, z)` fits: nothing that stops one crosses it there. */
  #clears(x: number, z: number, ground: number): boolean {
    const found = this.#boxesNear(x - RADIUS, z - RADIUS, x + RADIUS, z + RADIUS)
    const boxes = this.#boxes

    for (let k = 0; k < found; k++) {
      const box = boxes[this.#found[k]!]!

      if (box.maxy <= ground + STEP || box.miny >= ground + HEAD) continue
      if (box.maxx > x - RADIUS && box.minx < x + RADIUS && box.maxz > z - RADIUS && box.minz < z + RADIUS) return false
    }

    return true
  }

  /** The boxes that meet a square, each once, in `#found`; the list is reused by the next query. */
  #boxesNear(x0: number, z0: number, x1: number, z1: number): number {
    const stamp = ++this.#stamp
    const mark = this.#mark
    const found = this.#found
    const items = this.#items
    const starts = this.#starts
    let count = 0

    for (let bz = bucketOf(z0), zend = bucketOf(z1); bz <= zend; bz++) {
      for (let bx = bucketOf(x0), xend = bucketOf(x1); bx <= xend; bx++) {
        const bucket = bz * BUCKETS + bx

        for (let k = starts[bucket]!, end = starts[bucket + 1]!; k < end; k++) {
          const item = items[k]!

          if (mark[item] === stamp || count === found.length) continue
          mark[item] = stamp
          found[count++] = item
        }
      }
    }

    return count
  }

  /** Marks the cells the shut gates stand on for the search of the moment: no walk goes through them, and nothing measured meanwhile is kept. */
  #closeGates() {
    if (++this.#shutStamp === 0) {
      this.#shutCells.fill(0)
      this.#shutStamp = 1
    }
    const stamp = this.#shutStamp

    for (let g = 0; g < this.#gates.length; g++) {
      const { box } = this.#gates[g]!

      if (!box.alive) continue
      const x0 = Math.max(0, cellOf(box.minx - RADIUS))
      const x1 = Math.min(CELLS - 1, cellOf(box.maxx + RADIUS))
      const z0 = Math.max(0, cellOf(box.minz - RADIUS))
      const z1 = Math.min(CELLS - 1, cellOf(box.maxz + RADIUS))

      for (let iz = z0; iz <= z1; iz++) {
        for (let ix = x0; ix <= x1; ix++) this.#shutCells[at(ix, iz)] = stamp
      }
    }
  }
}

/** The boxes of the map by buckets of 4 m, each box in every bucket it meets: a start per bucket, then the boxes. */
const bucketed = (
  boxes: readonly ColliderBox[],
): {
  starts: Int32Array
  items: Int32Array
} => {
  const cells = BUCKETS * BUCKETS
  const counts = new Int32Array(cells + 1)
  const spans = new Int32Array(boxes.length * 4)

  for (let b = 0; b < boxes.length; b++) {
    const box = boxes[b]!

    spans[b * 4] = bucketOf(box.minx)
    spans[b * 4 + 1] = bucketOf(box.maxx)
    spans[b * 4 + 2] = bucketOf(box.minz)
    spans[b * 4 + 3] = bucketOf(box.maxz)
    for (let z = spans[b * 4 + 2]!; z <= spans[b * 4 + 3]!; z++) {
      for (let x = spans[b * 4]!; x <= spans[b * 4 + 1]!; x++) counts[z * BUCKETS + x + 1]!++
    }
  }
  for (let c = 0; c < cells; c++) counts[c + 1]! += counts[c]!

  const starts = counts
  const items = new Int32Array(counts[cells]!)
  const next = Int32Array.from(counts)

  for (let b = 0; b < boxes.length; b++) {
    const at4 = b * 4

    for (let z = spans[at4 + 2]!; z <= spans[at4 + 3]!; z++) {
      for (let x = spans[at4]!; x <= spans[at4 + 1]!; x++) items[next[z * BUCKETS + x]!++] = b
    }
  }

  return { starts, items }
}
