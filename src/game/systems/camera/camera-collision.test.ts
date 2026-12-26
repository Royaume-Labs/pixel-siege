import { describe, expect, it, vi } from 'vitest'
import { THIRD_PERSON_CAMERA } from '../../core/constants.ts'
import { CAMERA_COLLISION, resolveCameraCollision } from './camera-collision.ts'

describe('CAMERA_COLLISION', () => {
  it('follows the third-person camera constants', () => {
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

describe('resolveCameraCollision', () => {
  it('uses the maximum distance when no world or ray query is available', () => {
    for (const world of [
      null,
      undefined,
      {},
      { rayWorld: 'nope' },
    ]) {
      const result = resolveCameraCollision(
        // @ts-expect-error invalid worlds on purpose
        world,
        0.75,
        1.55,
        0,
        0,
        0,
        1,
      )
      expect(result.distance).toBe(CAMERA_COLLISION.maxDistance)
      expect(result.hit).toBe(false)
      expect(result.t).toBe(null)
      expect(result.x).toBeCloseTo(0.75)
      expect(result.y).toBeCloseTo(1.55)
      expect(result.z).toBeCloseTo(CAMERA_COLLISION.maxDistance)
    }
  })

  it('queries the world ray once with the legacy max distance and pulls the camera back', () => {
    const rayWorld = vi.fn(
      (
        ..._args: unknown[]
      ): {
        t: number
      } | null => ({ t: 2 }),
    )

    const result = resolveCameraCollision({ rayWorld }, 0.75, 1.55, 0, 0, 0, 1)

    expect(rayWorld).toHaveBeenCalledTimes(1)
    expect(rayWorld).toHaveBeenCalledWith(0.75, 1.55, 0, 0, 0, 1, CAMERA_COLLISION.maxDistance, null)
    expect(result.distance).toBeCloseTo(2 - CAMERA_COLLISION.margin)
    expect(result.hit).toBe(true)
    expect(result.t).toBe(2)
    expect(result.x).toBeCloseTo(0.75)
    expect(result.y).toBeCloseTo(1.55)
    expect(result.z).toBeCloseTo(1.65)
  })

  it('never places the camera closer than the legacy minimum distance', () => {
    const rayWorld = vi.fn(
      (
        ..._args: unknown[]
      ): {
        t: number
      } | null => ({ t: 0.2 }),
    )

    const result = resolveCameraCollision({ rayWorld }, 0.75, 1.55, 0, 0, 0, 1)

    expect(result.distance).toBe(CAMERA_COLLISION.minDistance)
    expect(result.z).toBeCloseTo(CAMERA_COLLISION.minDistance)
    expect(result.hit).toBe(true)
    expect(result.t).toBe(0.2)
  })

  it('treats a ground-plane hit like any other occlusion', () => {
    const rayWorld = vi.fn(() => ({ t: 1, col: null, ground: true }))

    const result = resolveCameraCollision({ rayWorld }, 0, 1, 0, 0, 0, 1)

    expect(result.hit).toBe(true)
    expect(result.distance).toBeCloseTo(1 - CAMERA_COLLISION.margin)
    expect(result.t).toBe(1)
  })

  it('clamps the camera height to the legacy floor', () => {
    const result = resolveCameraCollision(
      {
        rayWorld: () => null,
      },
      0,
      1,
      0,
      0,
      -1,
      0,
    )

    expect(result.hit).toBe(false)
    expect(result.distance).toBe(CAMERA_COLLISION.maxDistance)
    expect(result.y).toBe(CAMERA_COLLISION.floorY)
    expect(result.x).toBe(0)
    expect(result.z).toBe(0)
  })

  it('follows an angled ray along its direction', () => {
    const rayWorld = vi.fn(
      (
        ..._args: unknown[]
      ): {
        t: number
      } | null => ({ t: 3 }),
    )

    const result = resolveCameraCollision({ rayWorld }, 1, 2, 3, 0.6, 0, 0.8)

    const distance = 3 - CAMERA_COLLISION.margin
    expect(result.x).toBeCloseTo(1 + 0.6 * distance)
    expect(result.y).toBeCloseTo(2)
    expect(result.z).toBeCloseTo(3 + 0.8 * distance)
  })

  it('reuses the provided output object and resets it on a miss', () => {
    const out = { distance: 0, x: 0, y: 0, z: 0, hit: false, t: null }
    const world = {
      rayWorld: vi.fn(
        (
          ..._args: unknown[]
        ): {
          t: number
        } | null => ({ t: 2 }),
      ),
    }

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

  it('accepts custom collision options', () => {
    const options = { ...CAMERA_COLLISION, maxDistance: 10, minDistance: 1, margin: 0.5, floorY: 0.2 }
    const rayWorld = vi.fn(
      (
        ..._args: unknown[]
      ): {
        t: number
      } | null => ({ t: 3 }),
    )

    const result = resolveCameraCollision({ rayWorld }, 0, 0.1, 0, 0, 0, 1, null, options)

    expect(rayWorld.mock.calls[0][6]).toBe(10)
    expect(result.distance).toBe(2.5)
    expect(result.z).toBe(2.5)
  })
})
