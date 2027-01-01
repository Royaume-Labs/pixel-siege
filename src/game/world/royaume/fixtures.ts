/*
 * What moves in the buildings, as rules: panes that break, doors that swing,
 * shutters and portcullises that come down, and the great gate of the kingdom.
 * No drawing here. The game calls `update`, `shoot`, `use`, `push` and reads
 * `boxes`, whose `alive` follows what is open.
 */
import type { ColliderBox } from "@/game/world/royaume/colliders"
import { GATE } from "@/game/world/royaume/config"
import { MODELS, turned } from "@/game/world/royaume/model-data"
import { PLACED } from "@/game/world/royaume/models"

export interface MovingBox extends ColliderBox {
  alive: boolean
}
export interface Pane {
  x: number
  y: number
  z: number
  turn: number
  w: number
  h: number
  broken: boolean
}
/** `open` runs from 0 to 1; `side` is the way the leaf swings. */
export interface Door {
  x: number
  y: number
  z: number
  turn: number
  w: number
  h: number
  style: number
  open: number
  goal: number
  side: number
  box: MovingBox
}
/** `style`: 0 a shutter that rolls up, 1 a portcullis, 2 two leaves of oak. `up` runs from 0, closed, to 1. */
export interface Gate {
  x: number
  y: number
  z: number
  turn: number
  w: number
  h: number
  style: number
  up: number
  goal: number
  box: MovingBox
  lever: {
    x: number
    y: number
    z: number
    turn: number
  } | null
}

/** Seconds a door, a shutter and the great gate take. */
const SWING = 0.45
const ROLL = [2.2, 3.2, 4.5]
const REACH = 2.4

/** The box of something thin that spans `from..to` along the right of a facade and faces `turn`. */
const span = (x: number, y: number, z: number, turn: number, from: number, to: number, h: number, half: number, tag: string): MovingBox => {
  const [ax, az] = turned(from, -half, turn)
  const [bx, bz] = turned(to, half, turn)

  return {
    minx: x + Math.min(ax, bx),
    maxx: x + Math.max(ax, bx),
    miny: y,
    maxy: y + h,
    minz: z + Math.min(az, bz),
    maxz: z + Math.max(az, bz),
    tag,
    alive: true,
  }
}

export class Fixtures {
  readonly panes: Pane[] = []
  readonly doors: Door[] = []
  readonly gates: Gate[] = []
  /** The gate of the kingdom, at the end of the bridge: open until a wave starts. */
  readonly entrance: Gate
  /** Told of what happens, for the drawing and the sound. */
  onEvent: (
    what: "glass" | "door" | "gate" | "slam",
    at: {
      x: number
      y: number
      z: number
    },
  ) => void = () => {}
  readonly #paneBoxes: MovingBox[] = []
  /** The goals and the glass as the map was built: `state()` tells of what differs from them. */
  readonly #built = { doors: [] as number[], gates: [] as number[], panes: [] as boolean[] }

  constructor() {
    for (const p of PLACED) {
      const data = MODELS[p.model]
      const at = (x: number, y: number, z: number, turn: number) => {
        const [a, b] = turned(x, z, p.turn)

        return {
          x: p.x + a,
          y: p.y + y,
          z: p.z + b,
          turn: (turn + p.turn) % 4,
        }
      }
      for (const [x, y, z, turn, w, h, broken] of data.panes ?? []) {
        const pane = { ...at(x, y, z, turn), w, h, broken: Boolean(broken) }
        this.panes.push(pane)
        this.#built.panes.push(pane.broken)
        // The frame stops bodies even without its glass; shots go through.
        this.#paneBoxes.push({ ...span(pane.x, pane.y, pane.z, pane.turn, -w / 2, w / 2, h, 0.08, "pane"), projectile: false })
      }
      for (const [x, y, z, turn, w, h, style, state] of data.doors ?? []) {
        const d = at(x, y, z, turn)
        const box = span(d.x, d.y, d.z, d.turn, 0, w, h, 0.05, "door")
        box.alive = !state
        this.doors.push({ ...d, w, h, style, open: state, goal: state, side: -1, box })
        this.#built.doors.push(state)
      }
      for (const [x, y, z, turn, w, h, style, up, lx, ly, lz, lturn] of data.gates ?? []) {
        const g = at(x, y, z, turn)
        const box = span(g.x, g.y, g.z, g.turn, -w / 2, w / 2, h, 0.12, "gate")
        box.alive = !up
        this.gates.push({ ...g, w, h, style, up, goal: up, box, lever: lx === undefined ? null : at(lx, ly, lz, lturn) })
        this.#built.gates.push(up)
      }
    }
    const [w, z] = [19.6, GATE.z + 4]
    this.entrance = {
      x: GATE.x,
      y: 0,
      z,
      turn: 0,
      w,
      h: GATE.clear,
      style: 2,
      up: 1,
      goal: 1,
      lever: null,
      box: { ...span(GATE.x, 0, z, 0, -w / 2, w / 2, GATE.clear, 0.4, "entrance"), alive: false },
    }
    this.gates.push(this.entrance)
    this.#built.gates.push(1)
  }

  /** Every box that can change. Those of the panes never do: they are here to be added once. */
  get boxes(): readonly MovingBox[] {
    return [...this.doors.map((d) => d.box), ...this.gates.map((g) => g.box), ...this.#paneBoxes]
  }

  /** Whether the great gate stands open, or is on its way. */
  get entranceOpen() {
    return this.entrance.goal === 1
  }

  /** The gate stands across this z: north of it is inside the walls. */
  get gateZ() {
    return GATE.z
  }

  /** Closes the great gate behind the squad when a wave starts, or opens it again. */
  setEntrance(open: boolean) {
    this.#move(this.entrance, open)
  }

  #move(g: Gate, open: boolean) {
    if (g.goal === Number(open)) return
    g.goal = Number(open)
    this.onEvent("gate", g)
  }

  /** The door or lever within reach of a body, the nearest one. */
  near(
    x: number,
    z: number,
    y: number,
  ): {
    door?: Door
    gate?: Gate
  } | null {
    let best = REACH
    let found: {
      door?: Door
      gate?: Gate
    } | null = null
    for (const d of this.doors) {
      const [a, b] = turned(d.w / 2, 0, d.turn)
      const l = Math.hypot(d.x + a - x, d.z + b - z)
      if (l < best && Math.abs(d.y - y) < 2) [best, found] = [l, { door: d }]
    }
    for (const g of this.gates) {
      if (!g.lever) continue
      const l = Math.hypot(g.lever.x - x, g.lever.z - z)
      if (l < best && Math.abs(g.lever.y - y) < 3) [best, found] = [l, { gate: g }]
    }

    return found
  }

  /** The action key: swings the door or pulls the lever in reach. */
  use(x: number, z: number, y: number) {
    const found = this.near(x, z, y)
    if (found?.door) this.#swing(found.door, found.door.goal ? 0 : 1, x, z)
    else if (found?.gate) this.#move(found.gate, !found.gate.goal)

    return Boolean(found)
  }

  /** A body that walks into a door opens it: zombies need no key. */
  push(x: number, z: number) {
    for (const d of this.doors) {
      if (d.goal || Math.abs(d.x - x) > 2 || Math.abs(d.z - z) > 2) continue
      const [a, b] = turned(d.w / 2, 0, d.turn)
      if (Math.hypot(d.x + a - x, d.z + b - z) < 0.9) this.#swing(d, 1, x, z)
    }
  }

  #swing(d: Door, goal: number, x: number, z: number) {
    const [nx, nz] = turned(0, 1, d.turn)
    // Away from whoever opens it.
    if (goal) d.side = (x - d.x) * nx + (z - d.z) * nz > 0 ? 1 : -1
    d.goal = goal
    this.onEvent("door", d)
  }

  /** Breaks the first whole pane a shot meets before `reach`; returns it, or null. */
  shoot(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, reach: number) {
    let near = reach
    let hit: Pane | null = null
    for (const p of this.panes) {
      if (p.broken) continue
      const [nx, nz] = turned(0, 1, p.turn)
      const slope = dx * nx + dz * nz
      if (Math.abs(slope) < 1e-5) continue
      const k = ((p.x - ox) * nx + (p.z - oz) * nz) / slope
      if (k <= 0 || k >= near) continue
      const [rx, rz] = turned(1, 0, p.turn)
      if (Math.abs((ox + dx * k - p.x) * rx + (oz + dz * k - p.z) * rz) > p.w / 2 || oy + dy * k < p.y || oy + dy * k > p.y + p.h) continue
      near = k
      hit = p
    }
    if (hit) {
      hit.broken = true
      this.onEvent("glass", { x: hit.x, y: hit.y + hit.h / 2, z: hit.z })
    }

    return hit
  }

  update(dt: number) {
    for (const d of this.doors) {
      if (d.open === d.goal) continue
      d.open += Math.sign(d.goal - d.open) * Math.min(Math.abs(d.goal - d.open), dt / SWING)
      d.box.alive = d.open < 0.4
    }
    for (const g of this.gates) {
      if (g.up === g.goal) continue
      g.up += Math.sign(g.goal - g.up) * Math.min(Math.abs(g.goal - g.up), dt / ROLL[g.style])
      g.box.alive = g.up < 0.6
      if (g.up === 0) this.onEvent("slam", g)
    }
  }

  /** What differs from the map as built, in a text short enough to travel with a save or a snapshot: `d<rank>:<goal><+|->` a door and the way it swings, `g<rank>:<goal>` a gate, `p<rank>` a pane that broke. */
  state(): string {
    const out: string[] = []
    this.doors.forEach((d, i) => {
      if (d.goal !== this.#built.doors[i] || d.side !== -1) out.push(`d${i}:${d.goal}${d.side > 0 ? "+" : "-"}`)
    })
    this.gates.forEach((g, i) => {
      if (g.goal !== this.#built.gates[i]) out.push(`g${i}:${g.goal}`)
    })
    this.panes.forEach((p, i) => {
      if (p.broken !== this.#built.panes[i]) out.push(`p${i}`)
    })

    return out.join(",")
  }

  /**
   * Puts back a state `state()` wrote: what it names moves as it did on the machine that decided, the rest stands as built.
   * `settle` has everything already in place, for a run taken up again rather than one followed.
   */
  apply(state: string, settle = false) {
    // What this machine did not know yet is heard as it was where it happened.
    const known = new Set(this.state().split(","))
    this.doors.forEach((d, i) => {
      d.goal = this.#built.doors[i]
      d.side = -1
    })
    this.gates.forEach((g, i) => {
      g.goal = this.#built.gates[i]
    })
    this.panes.forEach((p, i) => {
      p.broken = this.#built.panes[i]
    })

    for (const entry of state.split(",")) {
      const found = /^([dgp])(\d+)(?::(\d)([+-])?)?$/.exec(entry)

      if (!found) continue
      const rank = Number(found[2])
      if (found[1] === "d" && this.doors[rank]) Object.assign(this.doors[rank], { goal: Number(found[3]), side: found[4] === "-" ? -1 : 1 })
      else if (found[1] === "g" && this.gates[rank]) this.gates[rank].goal = Number(found[3])
      else if (found[1] === "p" && this.panes[rank]) this.panes[rank].broken = true
    }

    if (settle) {
      for (const d of this.doors) d.box.alive = (d.open = d.goal) < 0.4
      for (const g of this.gates) g.box.alive = (g.up = g.goal) < 0.6

      return
    }

    for (const entry of state.split(",")) {
      if (known.has(entry)) continue
      const found = /^([dgp])(\d+)/.exec(entry)

      if (!found) continue
      const rank = Number(found[2])
      if (found[1] === "d" && this.doors[rank]) this.onEvent("door", this.doors[rank])
      else if (found[1] === "g" && this.gates[rank]) this.onEvent("gate", this.gates[rank])
      else if (found[1] === "p" && this.panes[rank]) this.onEvent("glass", {
        x: this.panes[rank].x,
        y: this.panes[rank].y + this.panes[rank].h / 2,
        z: this.panes[rank].z,
      })
    }
  }
}
