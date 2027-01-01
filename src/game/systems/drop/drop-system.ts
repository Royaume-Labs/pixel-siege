/*
 * The clock of the arrival and what each player does in it: stand, jump, fall,
 * glide, land. No rendering; the host of a session decides stands and jumps.
 */
import { DROP, type DropMode } from "@/game/data/drop"

export type DropLight = "red" | "orange" | "green"
export type DropStage = "seated" | "standing" | "queued" | "running" | "exiting" | "freefall" | "canopy" | "landing" | "landed"

export interface Jumper {
  id: number
  seat: number
  stoodAt: number | null
  jumpedAt: number | null
}

/** Times of stands and jumps, and the skip votes, as sent by the host. */
export interface DropMirror {
  time: number
  players: Readonly<Record<string, readonly [number | null, number | null]>>
  votes: readonly number[]
}

export interface Point {
  x: number
  y: number
  z: number
}

export interface DropOptions {
  mode: DropMode
  seed: string
  localId: number
  /** Skipping is refused the first time. */
  skippable: boolean
  zone: Point
  /** A guest waits for the host to decide. */
  authoritative?: boolean
}

const SEATS = 12
/** Difference with the host beyond which the clock is moved instead of drawn. */
const CLOCK_STEP = 0.3
/** Seconds a stand or a jump asked a little early is kept, until it can be done. */
export const ASK_GRACE = 0.8

const seatOrder = (seed: string): number[] => {
  let state = 2166136261

  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619)

  const seats = Array.from({ length: SEATS }, (_, index) => index)

  for (let index = SEATS - 1; index > 0; index--) {
    state = Math.imul(state ^ (state >>> 15), 2246822519) + index
    const other = (state >>> 0) % (index + 1)
    ;[seats[index], seats[other]] = [seats[other]!, seats[index]!]
  }

  return seats
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

export class DropSystem {
  readonly mode: DropMode
  readonly localId: number
  readonly skippable: boolean
  readonly zone: Point
  /** A guest follows the host, until it takes over. */
  authoritative: boolean
  /** Seconds of the aerial shot, before anyone is on board. */
  readonly opening: number
  readonly jumpers = new Map<number, Jumper>()
  time = 0
  skipped = false
  /** Offset the local player steered, in metres. */
  readonly steer = { x: 0, z: 0 }
  #seats: number[]

  constructor({ mode, seed, localId, skippable, zone, authoritative = true }: DropOptions) {
    this.mode = mode
    this.localId = localId
    this.skippable = skippable
    this.zone = { ...zone }
    this.authoritative = authoritative
    this.opening = skippable ? DROP.opening.again : DROP.opening.first
    this.#seats = seatOrder(seed)
    this.add(localId)
  }

  add(id: number): Jumper {
    let jumper = this.jumpers.get(id)

    if (!jumper) {
      const seat = this.mode === "solo" ? 0 : this.#seats[id % SEATS]!
      jumper = { id, seat, stoodAt: null, jumpedAt: null }
      this.jumpers.set(id, jumper)
    }

    return jumper
  }

  remove(id: number) {
    if (id !== this.localId) this.jumpers.delete(id)
  }

  /** The players who voted to skip, shown to everyone. */
  readonly votes = new Set<number>()

  /** One vote to skip: once everybody aboard has voted, the arrival is skipped. */
  vote(id: number) {
    this.add(id)
    this.votes.add(id)

    if ([...this.jumpers.keys()].every((aboard) => this.votes.has(aboard))) this.skip()
  }

  /** Seconds since boarding; negative during the aerial shot. */
  get cabinTime() {
    return this.time - this.opening
  }

  get light(): DropLight {
    const t = this.cabinTime
    const times = DROP[this.mode]

    if (t >= times.green) return "green"

    const ready = this.mode === "online" ? DROP.online.orange : DROP.solo.door
    return t >= ready ? "orange" : "red"
  }

  /** Seconds left before the light turns green. */
  get countdown() {
    return Math.max(0, DROP[this.mode].green - this.cabinTime)
  }

  /** Place in the line: the order players stood up in. */
  lineIndex(id: number): number {
    const jumper = this.jumpers.get(id)

    if (!jumper || jumper.stoodAt === null) return this.jumpers.size - 1

    let index = 0

    for (const other of this.jumpers.values()) {
      if (other === jumper || other.stoodAt === null) continue

      if (other.stoodAt < jumper.stoodAt || (other.stoodAt === jumper.stoodAt && other.id < jumper.id)) {
        index++
      }
    }

    return index
  }

  /** Metres from the spot of a player to the edge. */
  runSeconds(id: number): number {
    if (this.mode === "solo") return 0.8

    const spot = DROP.line.front - DROP.line.gap * this.lineIndex(id)
    return (128 - spot) / 16 / DROP.run
  }

  /** Whether the player in front has left the door. */
  #doorFree(id: number): boolean {
    const index = this.lineIndex(id)

    for (const other of this.jumpers.values()) {
      if (other.id === id || this.lineIndex(other.id) >= index) continue
      if (other.jumpedAt === null) return false
      if (this.cabinTime < other.jumpedAt + this.runSeconds(other.id) + DROP.doorClear) {
        return false
      }
    }

    return true
  }

  prompt(id: number): "stand" | "jump" | null {
    const jumper = this.jumpers.get(id)

    if (!jumper || jumper.jumpedAt !== null || this.cabinTime < 0) return null
    if (this.mode === "solo") {
      return this.light === "green" ? "jump" : null
    }
    if (jumper.stoodAt === null) {
      return this.light === "red" ? null : "stand"
    }

    const walking = this.cabinTime < jumper.stoodAt + DROP.standUp
    return this.light === "green" && !walking && this.#doorFree(id) ? "jump" : null
  }

  stand(id: number): boolean {
    if (this.prompt(id) !== "stand") return false

    this.jumpers.get(id)!.stoodAt = this.cabinTime
    return true
  }

  jump(id: number): boolean {
    if (this.prompt(id) !== "jump") return false

    this.#jumpNow(this.jumpers.get(id)!, this.cabinTime)
    return true
  }

  #jumpNow(jumper: Jumper, at: number) {
    // Alone in the helicopter, standing up is part of the jump.
    jumper.stoodAt ??= at
    jumper.jumpedAt = at
  }

  skip() {
    this.skipped = true
  }

  update(dt: number) {
    this.time += dt

    if (!this.authoritative) return

    const t = this.cabinTime

    if (this.mode === "online" && t >= DROP.online.green) {
      for (const jumper of this.jumpers.values()) {
        jumper.stoodAt ??= DROP.online.green
      }
    }

    if (t < DROP[this.mode].autoJump) return

    const line = [...this.jumpers.values()].sort((a, b) => this.lineIndex(a.id) - this.lineIndex(b.id))
    let last = -Infinity

    for (const jumper of line) {
      if (jumper.jumpedAt === null && t >= last + DROP.autoGap) {
        this.#jumpNow(jumper, t)
      }

      if (jumper.jumpedAt === null) return

      last = jumper.jumpedAt
    }
  }

  mirror(): DropMirror {
    return {
      time: this.time,
      players: Object.fromEntries([...this.jumpers.values()].map((j) => [j.id, [j.stoodAt, j.jumpedAt]])),
      votes: [...this.votes],
    }
  }

  apply({ time, players, votes }: DropMirror) {
    // Drawn to the host's clock rather than set: a jump of it would start the clips again.
    const drift = time - this.time

    if (Math.abs(drift) > CLOCK_STEP) this.time = time
    else if (Math.abs(drift) > 0.01) this.time += drift * 0.5

    for (const [id, [stoodAt, jumpedAt]] of Object.entries(players)) {
      const jumper = this.add(Number(id))
      jumper.stoodAt = stoodAt
      jumper.jumpedAt = jumpedAt
    }
    // Merged, not replaced: a vote of ours still on its way is not lost.
    for (const id of votes) this.votes.add(id)
  }

  /** Cabin time at which a player is out of the aircraft. */
  exitAt(id: number): number | null {
    const jumper = this.jumpers.get(id)

    if (!jumper || jumper.jumpedAt === null) return null

    const rise = this.mode === "solo" ? DROP.standUp : 0
    return jumper.jumpedAt + rise + this.runSeconds(id) + DROP.jumpExit
  }

  /** What a player is doing, and for how long. */
  stage(id: number): {
    stage: DropStage
    t: number
  } {
    if (this.skipped) return { stage: "landed", t: 0 }

    const jumper = this.jumpers.get(id)
    const now = this.cabinTime

    if (!jumper || jumper.stoodAt === null) return { stage: "seated", t: now }
    if (jumper.jumpedAt === null) {
      const t = now - jumper.stoodAt
      return t < DROP.standUp ? { stage: "standing", t } : { stage: "queued", t: t - DROP.standUp }
    }

    let t = now - jumper.jumpedAt

    if (this.mode === "solo") {
      if (t < DROP.standUp) return { stage: "standing", t }

      t -= DROP.standUp
    }

    const steps: [DropStage, number][] = [
      ["running", this.runSeconds(id)],
      ["exiting", DROP.jumpExit],
      ["freefall", DROP.freefall],
      ["canopy", DROP.canopy],
      ["landing", DROP.touchdown],
    ]

    for (const [stage, duration] of steps) {
      if (t < duration) return { stage, t }

      t -= duration
    }

    return { stage: "landed", t }
  }

  /** The local player has the ground under their feet again. */
  get grounded() {
    return this.stage(this.localId).stage === "landed"
  }

  /** Cabin time the last player lands, once everyone has jumped. */
  get lastLanding(): number | null {
    if (this.skipped) return this.cabinTime

    let last = -Infinity

    for (const { id } of this.jumpers.values()) {
      const exit = this.exitAt(id)

      if (exit === null) return null

      last = Math.max(last, exit + DROP.freefall + DROP.canopy)
    }

    return last
  }

  /** Seconds since the last landing; `null` before. */
  get sinceLanded(): number | null {
    const last = this.lastLanding
    return last === null || this.cabinTime < last ? null : this.cabinTime - last
  }

  /** Where the aircraft flies, towards -Z, at a cabin time. */
  aircraft(at = this.cabinTime): Point {
    return {
      x: this.zone.x,
      y: this.zone.y + DROP.altitude,
      z: this.zone.z + DROP.lead + (DROP[this.mode].green - at) * DROP.speed,
    }
  }

  steerBy(x: number, z: number, dt: number) {
    const { steer } = this
    steer.x += x * DROP.steerSpeed * dt
    steer.z += z * DROP.steerSpeed * dt
    const far = Math.hypot(steer.x, steer.z)

    if (far > DROP.steerRadius) {
      steer.x *= DROP.steerRadius / far
      steer.z *= DROP.steerRadius / far
    }
  }

  /** Where the local player ends: by the flare, apart from the others. */
  target(): Point {
    const index = this.lineIndex(this.localId)
    const angle = index * 2.4
    const radius = 2.5 + index * 0.45
    return {
      x: this.zone.x + Math.cos(angle) * radius + this.steer.x,
      y: this.zone.y,
      z: this.zone.z + Math.sin(angle) * radius + this.steer.z,
    }
  }

  /** Position of the local player once out of the aircraft. */
  airPosition(ground: number): Point | null {
    const exit = this.exitAt(this.localId)

    if (exit === null || this.cabinTime < exit) return null

    const from = this.aircraft(exit)
    const to = this.target()
    const t = this.cabinTime - exit
    const total = DROP.freefall + DROP.canopy
    const along = clamp01(t / total)
    const eased = 1 - (1 - along) * (1 - along)
    const fallEnd = from.y - DROP.freefallDrop
    const fall = clamp01(t / DROP.freefall)
    const y =
      t < DROP.freefall ? from.y - DROP.freefallDrop * fall * (0.4 + 0.6 * fall) : fallEnd + (ground - fallEnd) * clamp01((t - DROP.freefall) / DROP.canopy)
    return {
      x: from.x + (to.x - from.x) * eased,
      y,
      z: from.z + (to.z - from.z) * eased,
    }
  }
}
