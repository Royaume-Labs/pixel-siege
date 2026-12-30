import { describe, expect, it, vi } from "vitest"
import * as THREE from "three"
import { WAVES } from "@/game/data/waves"
import { StormView } from "@/game/render/storm-view"
import type { Storm } from "@/game/systems/progression/progression-system"

const STORM: Storm = {
  at: { x: 2, y: 1, z: -4 },
  strikes: [
    { x: 10, z: 0 },
    { x: -6, z: 8 },
  ],
}

const shown = (view: StormView) => view.group.children.filter((child) => child.visible).length

describe("StormView", () => {
  it("raises its light from the beacon, strikes when it reaches the sky, then goes", () => {
    const struck = vi.fn()
    const view = new StormView({
      heightAt: () => 0,
      onStrike: struck,
    })
    const total = view.group.children.length
    expect(shown(view)).toBe(0)

    view.play(STORM)
    view.update(0.05)
    // The column and its halo; no lightning yet.
    expect(shown(view)).toBeGreaterThanOrEqual(3)
    expect(struck).not.toHaveBeenCalled()

    view.update(WAVES.callStrikeDelay)
    expect(struck).toHaveBeenCalledTimes(1)
    expect(struck.mock.calls[0]![0]).toEqual(STORM.strikes)
    // The bolts of every strike come up, seven pieces each, flickering.
    for (let i = 0; i < 10 && shown(view) < 3 + 7 * 2; i++) view.update(0.02)

    expect(shown(view)).toBeGreaterThanOrEqual(3 + 7 * 2)

    view.update(0.1)
    view.update(5)
    expect(shown(view)).toBe(0)
    // Nothing was added or taken from the scene: an update after the storm changes nothing.
    expect(view.group.children).toHaveLength(total)
    view.update(1)
    expect(shown(view)).toBe(0)

    view.dispose()
    expect(view.group.parent).toBeNull()
  })

  it("sets the flash of each strike on the ground under it", () => {
    const view = new StormView({
      heightAt: (x) => (x > 0 ? 3 : 0),
    })

    view.play(STORM)
    // Only the strikes of the call have a flash of their own: the others wait, dark.
    const flashes = view.group.children
      .filter((child) => child instanceof THREE.Mesh && child.geometry instanceof THREE.CircleGeometry && child.geometry.parameters.segments === 20)
      .slice(0, STORM.strikes.length)
    // In the group's place, the beacon's base, a metre above the ground here.
    expect(flashes.map((flash) => flash.position.y)).toEqual([3 - 1 + 0.04, 0 - 1 + 0.04])
    expect(flashes.map((flash) => [flash.position.x, flash.position.z])).toEqual([
      [8, 4],
      [-8, 12],
    ])
    view.dispose()
  })
})
