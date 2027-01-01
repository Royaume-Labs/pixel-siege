/* What is under a roof: the sound changes there, and the wind brings nothing in. */
import { castleRise } from "@/game/world/royaume/castle"
import { CASTLE } from "@/game/world/royaume/config"
import { heightAt } from "@/game/world/royaume/grid"
import { PLACED } from "@/game/world/royaume/models"

/** A model whose roof stops no body, so that no box tells of it. */
const ROOFED = /^hangar/
/** Roofs over a floor one walks on. A box over the head, wide enough not to be an awning. */
const ROOFS = PLACED.flatMap((p, room) => {
  if (p.model === "castle") return []
  const over = p.boxes.filter(([x0, x1, y0, , z0, z1]) => y0 - p.y >= 1.9 && (x1 - x0) * (z1 - z0) > 40)
  const all = ROOFED.test(p.model) ? [[p.x0, p.x1, Math.max(...p.boxes.map((b) => b[3])), 0, p.z0, p.z1]] : over

  return all.map(([x0, x1, y, , z0, z1]) => ({ x0, x1, y, z0, z1, room }))
})
export const OUTSIDE = -1
export const NAVE = -2
/** Highest vault of the castle, above the ground of its halls. */
const VAULT = 26

/** Which roof is over a point: the rank of its model in `PLACED`, `NAVE` for the castle, or `OUTSIDE`. */
export const roomAt = (x: number, y: number, z: number) => {
  const [cx, cz] = [Math.abs(x - CASTLE.x), z - CASTLE.z]
  // The steps before the great door and those of the wings are in the open.
  if (cz < 0 && !(cx >= 28.5 && cz >= -30) && castleRise(x, z) > 0) return y < heightAt(x, z) + VAULT ? NAVE : OUTSIDE
  for (const r of ROOFS) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && y < r.y) return r.room

  return OUTSIDE
}
