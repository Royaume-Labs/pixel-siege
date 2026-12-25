import { describe, expect, it } from 'vitest'
import { swingPose } from './knife-swing.ts'

const pose = () => ({ x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0 })

describe('swingPose', () => {
  it('starts and ends at rest', () => {
    for (const attack of ['stab', 'slash'] as const) {
      for (const t of [0, 1]) {
        const at = swingPose(attack, 0, t, pose())
        for (const value of Object.values(at)) expect(value).toBeCloseTo(0)
      }
    }
  })

  it('raises the arm before a stab comes down', () => {
    expect(swingPose('stab', 0, 0.35, pose()).y).toBeGreaterThan(0)
    expect(swingPose('stab', 0, 0.75, pose()).y).toBeLessThan(0)
  })

  it('slashes a different way on each hit of a burst', () => {
    const ways = [0, 1, 2, 3].map((step) =>
      JSON.stringify(swingPose('slash', step, 0.5, pose())),
    )
    expect(new Set(ways).size).toBe(4)
  })
})
