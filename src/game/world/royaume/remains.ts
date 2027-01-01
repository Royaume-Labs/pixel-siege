/* Stains and bodies, on every road of the kingdom and in the yards behind the houses. */
import { heightAt, isWalkable, kindAt } from "@/game/world/royaume/grid"
import { PLACED } from "@/game/world/royaume/models"
import { seeded } from "@/game/world/royaume/noise"
import type { Body, Mark, MarkKind } from "@/game/world/royaume/placements"
import { ROAD_LINES } from "@/game/world/royaume/roads"
import { SCENE_BODIES, SCENE_MARKS } from "@/game/world/royaume/streets"

/** What the tarmac shows, then what the pavement does; twice named, twice as often. `[kind, least size, more]`. */
const ROAD: readonly (readonly [MarkKind, number, number])[] = [
  ["tyres", 3, 3],
  ["tyres", 3, 3],
  ["oil", 1.4, 2],
  ["cracks", 2, 3],
  ["cracks", 2, 3],
  ["puddle", 2, 3],
  ["dirt", 2, 3],
  ["smear", 2.4, 2],
  ["papers", 2, 2],
  ["pool", 1.2, 1.2],
  ["soot", 2, 3],
]
const SIDE: readonly (readonly [MarkKind, number, number])[] = [
  ["papers", 1.6, 2],
  ["rubbish", 1.4, 2],
  ["rubbish", 1.4, 2],
  ["dirt", 2, 3],
  ["splash", 1, 1.4],
  ["puddle", 1.6, 2],
  ["cracks", 1.6, 2],
  ["pool", 1, 1],
  ["soot", 1.6, 2],
]

const random = seeded(77)
const taken = (x: number, z: number, margin: number) =>
  PLACED.some((p) => p.model !== "castle" && x > p.x0 - margin && x < p.x1 + margin && z > p.z0 - margin && z < p.z1 + margin)
const flat = (x: number, z: number, r: number) =>
  isWalkable(kindAt(x, z)) && Math.abs(heightAt(x + r, z) - heightAt(x - r, z)) < r * 0.8 && Math.abs(heightAt(x, z + r) - heightAt(x, z - r)) < r * 0.8

const marks: Mark[] = [...SCENE_MARKS]
const bodies: Body[] = [...SCENE_BODIES]

for (const { line, width } of ROAD_LINES) {
  for (let i = 2; i < line.length; i += 3) {
    const p = line[i]
    const side = random() < 0.5
    const list = side ? SIDE : ROAD
    const off = side ? (random() < 0.5 ? -1 : 1) * (width / 2 + 0.8 + random() * 2.4) : (random() - 0.5) * (width - 2)
    const [kind, least, more] = list[Math.floor(random() * list.length)]
    const [x, z, size] = [p.x + p.nx * off, p.z + p.nz * off, least + random() * more]
    const along = Math.atan2(-p.nz, p.nx)
    if (!flat(x, z, size / 2) || (side && taken(x, z, 0.4))) continue
    marks.push(
      kind === "tyres"
        ? [kind, x, z, 2, size * 1.6, along + (random() - 0.5) * 0.7]
        : kind === "smear"
          ? [kind, x, z, 1.1, size, random() * 6.3]
          : [kind, x, z, size, size * (0.7 + random() * 0.3), random() * 6.3],
    )
  }
  for (let i = 9; i < line.length; i += 11 + Math.floor(random() * 8)) {
    const p = line[i]
    const off = (random() - 0.5) * (width + 5)
    const [x, z] = [p.x + p.nx * off, p.z + p.nz * off]
    if (!flat(x, z, 1) || taken(x, z, 0.7) || bodies.some((b) => Math.hypot(b[0] - x, b[1] - z) < 2.5)) continue
    bodies.push([x, z, random() * 6.3, Math.floor(random() * 2)])
    marks.push(["pool", x, z, 1.5 + random(), 1.3 + random(), random() * 6.3])
  }
}

export const MARKS: readonly Mark[] = marks
export const BODIES: readonly Body[] = bodies
