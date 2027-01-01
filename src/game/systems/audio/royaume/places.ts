/*
 * What the map tells the ear: where the sounds are, what is under a roof, how the
 * wind takes a place, and what the feet tread on. Pure data: no Web Audio here.
 */
import { FALLS, LANDING, PAVINGS, RAMPS, WATER_Y, type Rect } from "@/game/world/royaume/config"
import { castleRise } from "@/game/world/royaume/castle"
import { heightAt, isWall, kindAt, wallTop, at, cellOf } from "@/game/world/royaume/grid"
import { MODELS, turned } from "@/game/world/royaume/model-data"
import { APRONS, PLACED, type Placed } from "@/game/world/royaume/models"
import { GROWTH } from "@/game/world/royaume/nature"
import { smoothstep } from "@/game/world/royaume/noise"
import { BODIES } from "@/game/world/royaume/remains"
import { ROAD_LINES } from "@/game/world/royaume/roads"
import { NAVE, OUTSIDE, roomAt } from "@/game/world/royaume/rooms"

export interface Point {
  x: number
  y: number
  z: number
}
export type Surface = "grass" | "stone" | "asphalt" | "wood" | "tile"
export type SourceKind = "fire" | "fall" | "river" | "fountain" | "neon" | "static" | "cloth" | "crickets" | "flies"
/** `room`: the roof it is under, as `roomAt` tells it. */
export interface Source extends Point {
  kind: SourceKind
  gain: number
  room: number
}

/** Metres at which a source is at its full strength, metres at which it is gone, and its strength. */
export const CARRY: Record<
  SourceKind,
  {
    near: number
    reach: number
    gain: number
  }
> = {
  fire: { near: 3, reach: 42, gain: 0.7 },
  fall: { near: 22, reach: 260, gain: 1.5 },
  river: { near: 7, reach: 62, gain: 0.7 },
  fountain: { near: 4, reach: 36, gain: 0.7 },
  neon: { near: 1.6, reach: 13, gain: 0.34 },
  static: { near: 1.4, reach: 12, gain: 0.3 },
  cloth: { near: 3, reach: 26, gain: 0.8 },
  crickets: { near: 4, reach: 34, gain: 0.22 },
  flies: { near: 1, reach: 7, gain: 0.3 },
}
/** Never more than this many of one kind at once: a street of neon is still a street. */
const ALIKE = 3

/** What is left of a sound after `d` metres: whole up to `near`, nothing at `reach`. */
export const carried = (d: number, near: number, reach: number) => (near / Math.max(near, d)) * (1 - smoothstep(0.55, 1, d / reach))

/** How much a room rings, 0 to 1. */
export const echoOf = (room: number) => {
  if (room === OUTSIDE) return 0.12
  if (room === NAVE) return 1
  const { x0, x1, z0, z1 } = PLACED[room]

  return (x1 - x0) * (z1 - z0) > 380 ? 0.6 : 0.22
}

/** What the wind meets: `high` over the valley and `walls` around, both 0 to 1. */
export const airAt = (x: number, y: number, z: number) => {
  let walls = 0
  for (let i = 0; i < 8; i++) {
    const [dx, dz] = [
      Math.sin(i * 0.785),
      Math.cos(i * 0.785),
    ]
    for (let d = 4; d <= 28; d += 4) {
      const [wx, wz] = [x + dx * d, z + dz * d]
      if (!isWall(kindAt(wx, wz)) || wallTop[at(cellOf(wx), cellOf(wz))] < y) continue
      walls += (1 - d / 32) / 3

      break
    }
  }

  return {
    high: smoothstep(2, 46, y),
    walls: Math.min(1, walls),
  }
}

/** Floors by the names of the houses; the others are poured concrete. */
const FLOORING: readonly (readonly [RegExp, Surface])[] = [
  [/-bar$|school|books|hotel|cinema|homes|^manor|^shop|^house/, "wood"],
  [/diner|grocery|laundry|pharmacy|clinic|police|bank|press|^flats|office|canteen|lockers/, "tile"],
  [/^market-hall|chapel/, "stone"],
]
const within = (r: Rect, x: number, z: number) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1

/** What a foot at this height treads on. */
export const surfaceAt = (x: number, y: number, z: number): Surface => {
  const room = roomAt(x, y + 1, z)
  if (y > heightAt(x, z) + 0.5) return "wood"
  if (room === NAVE) return "stone"
  if (room !== OUTSIDE) return FLOORING.find(([name]) => name.test(PLACED[room].model))?.[1] ?? "asphalt"
  if (RAMPS.some((r) => r.stairs && within(r, x, z)) || castleRise(x, z) > 0) return "stone"
  if (
    ROAD_LINES.some((r) => r.line.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (r.width / 2) ** 2)) ||
    Math.hypot(x - LANDING.x, z - LANDING.z) < LANDING.pad
  ) return "asphalt"
  const paving = PAVINGS.find((p) => within(p, x, z))
  if (paving) return paving.with === "asphalt" ? "asphalt" : "stone"

  return "cbr".includes(kindAt(x, z)) || APRONS.some((a) => within(a, x, z)) ? "stone" : "grass"
}

/** The nearest water of the moat, within `reach` metres; false if there is none. */
export const findWater = (from: Point, to: Point, reach: number) => {
  for (let d = 2; d < reach; d += 5) {
    for (let i = 0; i < 16; i++) {
      const [x, z] = [from.x + Math.sin(i * 0.3927) * d, from.z + Math.cos(i * 0.3927) * d]
      if (!"wb".includes(kindAt(x, z))) continue
      Object.assign(to, { x, y: WATER_Y, z })

      return true
    }
  }

  return false
}

/** A point of a model, once it stands in the map. */
const worldly = (p: Placed, x: number, y: number, z: number): Point => {
  const [a, b] = turned(x * Math.cos(p.yaw) + z * Math.sin(p.yaw), z * Math.cos(p.yaw) - x * Math.sin(p.yaw), p.turn)

  return {
    x: p.x + a,
    y: p.y + y,
    z: p.z + b,
  }
}

/** Everything that sounds without end and stays where it is. */
export const SOURCES: readonly Source[] = (() => {
  const found: Source[] = []
  const add = (kind: SourceKind, p: Point, gain = 1, merge = 0) => {
    const room = roomAt(p.x, p.y, p.z)
    // The six fires of one burning house are one fire, a little louder.
    const same = merge && found.find((s) => s.kind === kind && s.room === room && Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z) < merge)
    if (same) same.gain = Math.hypot(same.gain, gain * 0.6)
    else found.push({ kind, ...p, gain, room })
  }
  for (const p of PLACED) {
    const m = MODELS[p.model]
    for (const [x, y, z, size] of m.fires ?? []) add("fire", worldly(p, x, y, z), Math.min(1.3, 0.5 + size * 0.3), 9)
    for (const [x, y, z, radius, power, , flicker] of m.lights ?? []) {
      // A lamp that wavers is a fire if it is strong, a television if it is small and low, else a tube that dies.
      if (!flicker || power > 1) continue
      const tv = radius === 4 && y < 1.5
      add(tv ? "static" : "neon", worldly(p, x, y, z), tv ? 1 : power, tv ? 0 : 5)
    }
    for (const [x, y, z] of m.torches ?? []) add("fire", worldly(p, x, y, z), 0.12, 7)
    if (p.model === "brazier") add("fire", worldly(p, 0, 1, 0), 0.45)
    if (p.model === "fountain") add("fountain", worldly(p, 0, 1.4, 0))
    for (const [x, y, z] of m.banners ?? []) {
      const top = worldly(p, x, y, z)
      // No wind under a roof.
      if (roomAt(top.x, top.y, top.z) === OUTSIDE) add("cloth", top, 1, 9)
    }
    if (/^(market-tent|army-tent|stall|laundry$)/.test(p.model)) add("cloth", worldly(p, 0, 2.4, 0), 0.7)
    for (const [x, y, z] of m.bodies ?? []) add("flies", worldly(p, x, y + 0.6, z), 1, 6)
  }
  for (const [x, z] of BODIES) add("flies", { x, y: heightAt(x, z) + 0.6, z }, 1, 6)
  for (const f of FALLS) add("fall", { x: f.x + Math.sin(f.angle) * 6, y: WATER_Y + 6, z: f.z + Math.cos(f.angle) * 6 })
  GROWTH.filter((g) => g.kind !== "rock").forEach((g, i) => {
    if (i % 4 === 0) add("crickets", { x: g.x, y: g.y + 0.4, z: g.z })
  })

  return found
})()

/** How loud a source is at the ear, before walls. */
export const loudness = (s: Source, ear: Point) => {
  const { near, reach, gain } = CARRY[s.kind]

  return s.gain * gain * carried(Math.hypot(s.x - ear.x, s.y - ear.y, s.z - ear.z), near, reach)
}

/** What a wall takes away: nothing in one place, most of it from one house to another. */
export const throughWalls = (a: number, b: number) => (a === b ? 1 : a === OUTSIDE || b === OUTSIDE ? 0.34 : 0.12)

/**
 * The loudest sources at the ear, `most` at the most. One already `held` keeps its
 * place against one barely louder, so that nothing comes and goes on a threshold.
 */
export const pickSources = (sources: readonly Source[], ear: Point, room: number, most: number, held: { has(s: Source): boolean }) => {
  const heard: {
    s: Source
    level: number
  }[] = []
  for (const s of sources) {
    const level = loudness(s, ear) * throughWalls(room, s.room) * (held.has(s) ? 1.3 : 1)
    if (level > 0.004) heard.push({ s, level })
  }
  heard.sort((a, b) => b.level - a.level)
  const count = new Map<SourceKind, number>()

  return heard
    .filter(({ s }) => {
      const n = (count.get(s.kind) ?? 0) + 1
      count.set(s.kind, n)

      return n <= ALIKE
    })
    .slice(0, most)
    .map((h) => h.s)
}

/** Tells from where a body is, frame after frame, when a foot comes down. */
export class Gait {
  #x = 0
  #z = 0
  #top = 0
  #gone = 0
  #standing = true

  /** `fall`: metres dropped, on a landing alone. */
  step(
    dt: number,
    x: number,
    y: number,
    z: number,
    standing: boolean,
  ): {
    what: "step" | "land"
    fall: number
  } | null {
    const moved = Math.hypot(x - this.#x, z - this.#z)
    this.#x = x
    this.#z = z
    const landed = standing && !this.#standing
    this.#standing = standing
    // Carried elsewhere at once: no foot did that.
    if (moved > 3) {
      this.#gone = 0
      this.#top = y

      return null
    }
    if (!standing) {
      this.#top = Math.max(this.#top, y)

      return null
    }
    const fall = this.#top - y
    this.#top = y
    if (landed && fall > 0.3) {
      this.#gone = 0

      return { what: "land", fall }
    }
    this.#gone += moved
    // Strides grow with the pace: 2.7 steps a second at a walk, 3.2 at a run.
    if (dt <= 0 || this.#gone < 1.2 + (moved / dt) * 0.19) return null
    this.#gone = 0

    return { what: "step", fall: 0 }
  }
}
