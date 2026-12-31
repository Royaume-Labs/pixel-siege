import { describe, expect, it, vi } from "vitest"
import { THIRD_PERSON_CAMERA } from "@/game/core/constants"
import { CAMERA_COLLISION, resolveCameraCollision } from "@/game/systems/camera/camera-collision"

describe("CAMERA_COLLISION", () => {
  it("follows the third-person camera constants", () => {
    expect(CAMERA_COLLISION.shoulderOffset).toBe(THIRD_PERSON_CAMERA.SHOULDER_OFFSET)
    expect(CAMERA_COLLISION.maxDistance).toBe(THIRD_PERSON_CAMERA.DISTANCE)
    expect(CAMERA_COLLISION.minDistance).toBe(THIRD_PERSON_CAMERA.MIN_DISTANCE)
    expect(CAMERA_COLLISION.margin).toBe(THIRD_PERSON_CAMERA.OCCLUSION_MARGIN)
    expect(CAMERA_COLLISION.floorY).toBe(THIRD_PERSON_CAMERA.MIN_HEIGHT)
    expect(CAMERA_COLLISION.maxDistance).toBe(3.3)
    expect(CAMERA_COLLISION.minDistance).toBe(0.6)
    expect(CAMERA_COLLISION.margin).toBe(0.35)
    expect(CAMERA_COLLISION.floorY).toBe(0.35)
  })
})

describe("resolveCameraCollision", () => {
  it("treats a ground-plane hit like any other occlusion", () => {
    const rayWorld = vi.fn(() => ({ t: 1, col: null, ground: true }))

    const result = resolveCameraCollision({ rayWorld }, 0, 1, 0, 0, 0, 1)

    expect(result.hit).toBe(true)
    expect(result.distance).toBeCloseTo(1 - CAMERA_COLLISION.margin)
    expect(result.t).toBe(1)
  })

  it("reuses the provided output object and resets it on a miss", () => {
    const out = { distance: 0, x: 0, y: 0, z: 0, hit: false, t: null }
    const world = { rayWorld: vi.fn((..._args: unknown[]): { t: number } | null => ({ t: 2 })) }

    const hit = resolveCameraCollision(world, 0, 1, 0, 0, 0, 1, out)
    expect(hit).toBe(out)
    expect(out.hit).toBe(true)
    expect(out.t).toBe(2)

    world.rayWorld.mockReturnValue(null)
    const miss = resolveCameraCollision(world, 0, 1, 0, 0, 0, 1, out)
    expect(miss).toBe(out)
    expect(out.hit).toBe(false)
    expect(out.t).toBe(null)
    expect(out.distance).toBe(CAMERA_COLLISION.maxDistance)
    expect(out.z).toBeCloseTo(CAMERA_COLLISION.maxDistance)
  })
})
