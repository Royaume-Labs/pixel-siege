/* Trees and rocks that stand in the sectors. They stop bodies, so the map owns them, not the drawing. */
import { LANDING, RAMPS, RANGE } from "@/game/world/royaume/config"
import { heightAt, kindAt } from "@/game/world/royaume/grid"
import { PLACED, isCovered } from "@/game/world/royaume/models"
import { noise, seeded } from "@/game/world/royaume/noise"
import { LAMPS, ROAD_LINES } from "@/game/world/royaume/roads"

export interface Growth {
  x: number
  y: number
  z: number
  size: number
  turn: number
  kind: "pine" | "green" | "red" | "rock"
}

const near = new Set<string>()
const key = (x: number, z: number) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`
const keepClear = (x: number, z: number, r: number) => {
  for (let a = -r; a <= r; a += 4) for (let b = -r; b <= r; b += 4) near.add(key(x + a, z + b))
}
for (const { line } of ROAD_LINES) for (const p of line) keepClear(p.x, p.z, 8)
for (const l of LAMPS) keepClear(l.x, l.z, 4)
for (const r of RAMPS) for (let x = r.x0 - 8; x <= r.x1 + 8; x += 4) for (let z = r.z0 - 8; z <= r.z1 + 8; z += 4) near.add(key(x, z))
for (const p of PLACED) for (let x = p.x0 - 5; x <= p.x1 + 5; x += 3) for (let z = p.z0 - 5; z <= p.z1 + 5; z += 3) near.add(key(x, z))
keepClear(RANGE.x, RANGE.z - 18, 22)
keepClear(LANDING.x, LANDING.z, 24)

export const GROWTH: readonly Growth[] = (() => {
  const random = seeded(11)
  const found: Growth[] = []
  for (let i = 0; i < 5200; i++) {
    const x = (random() * 2 - 1) * 480
    const z = (random() * 2 - 1) * 480
    const k = kindAt(x, z)
    const [pick, size, turn] = [
      random(),
      random(),
      random() * 6.3,
    ]
    if (!"1234".includes(k) || near.has(key(x, z)) || isCovered(x, z)) continue
    // Clear of the ramparts, gathered in groves.
    if (
      [
        [6, 0],
        [-6, 0],
        [0, 6],
        [0, -6],
      ].some(([a, b]) => kindAt(x + a, z + b) !== k)
    )
      continue
    if (noise(x / 38 + 9, z / 38) < 0.52 && pick > 0.2) continue
    if (found.some((g) => Math.hypot(g.x - x, g.z - z) < 7)) continue
    const kind = pick < 0.28 ? "rock" : pick < (k === "2" ? 0.5 : 0.78) ? "pine" : pick < (k === "2" ? 0.75 : 0.92) ? "green" : "red"
    found.push({ x, y: heightAt(x, z), z, size: kind === "rock" ? 0.9 + size * 1.5 : 0.75 + size * 0.45, turn, kind })
  }

  return found
})()

/** A rock is one boulder and two smaller ones against it. */
export const boulders = (g: Growth) =>
  [
    [0, 0, 1],
    [1.1, 0.5, 0.6],
    [-0.7, 0.9, 0.45],
  ].map(([dx, dz, s]) => ({ x: g.x + dx * g.size, z: g.z + dz * g.size, size: g.size * s, turn: g.turn + dx }))
