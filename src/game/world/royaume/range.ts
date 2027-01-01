/*
 * The shooting range as rules: a lever raises or drops the targets, a hit drops
 * one, and it rises again. No drawing here; the game or the viewer feeds it.
 */
import { RANGE } from "@/game/world/royaume/config"
import { heightAt } from "@/game/world/royaume/grid"

/** Seconds a target stays down after a hit, and what it takes to swing. */
const DOWN = 2.4
const SWING = 0.28
const HALF_WIDTH = 0.42
const TOP = 1.86

export interface Target {
  x: number
  y: number
  z: number
  /** 0 lies down, 1 stands. */ up: number
  wait: number
}

export class ShootingRange {
  readonly targets: Target[] = RANGE.distances.flatMap((d, row) =>
    RANGE.lanes.map((lane) => {
      const [x, z] = [RANGE.x + lane + (row % 2) * 1.2, RANGE.z - d]

      return {
        x,
        y: heightAt(x, z),
        z,
        up: 0,
        wait: 0,
      }
    }),
  )
  raised = false
  score = 0

  /** The lever: every target up and the score back to zero, or every target down. */
  toggle() {
    this.raised = !this.raised
    if (this.raised) this.score = 0
    for (const t of this.targets) t.wait = 0
  }

  /** Whether a body at this place can reach the lever. */
  canUse(x: number, z: number) {
    return Math.hypot(x - RANGE.lever.x, z - RANGE.lever.z) < 2.6
  }

  /** Drops the first standing target a ray meets before `reach`; returns its points, 0 for a miss. */
  shoot(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, reach: number) {
    let best: Target | null = null
    let near = reach
    let height = 0
    for (const t of this.targets) {
      if (t.up < 0.8 || Math.abs(dz) < 1e-6) continue
      const k = (t.z - oz) / dz
      const y = oy + dy * k - t.y
      if (k <= 0 || k >= near || Math.abs(ox + dx * k - t.x) > HALF_WIDTH || y < 0.3 || y > TOP) continue
      best = t
      near = k
      height = y
    }
    if (!best) return 0
    best.wait = DOWN
    // The head counts double.
    const points = height > 1.42 ? 20 : 10
    this.score += points

    return points
  }

  update(dt: number) {
    for (const t of this.targets) {
      t.wait = Math.max(0, t.wait - dt)
      const goal = this.raised && t.wait === 0 ? 1 : 0
      t.up += Math.sign(goal - t.up) * Math.min(Math.abs(goal - t.up), dt / SWING)
    }
  }
}
