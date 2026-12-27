import { describe, expect, it } from 'vitest'
import { spatialize } from '@/ui/voice/spatialize'

const listener = { x: 0, y: 0, z: 0, yaw: 0 }

const at = (x: number, z: number) => ({ x, y: 0, z })

describe('spatialize', () => {
  it('fades from the full level near to nothing at the range', () => {
    expect(spatialize(listener, at(0, -3), 32).gain).toBe(1)
    expect(spatialize(listener, at(0, -18), 32).gain).toBeCloseTo(0.5)
    expect(spatialize(listener, at(0, -40), 32).gain).toBe(0)
  })

  it('places a voice on the side it comes from', () => {
    expect(spatialize(listener, at(5, 0), 32).pan).toBeCloseTo(1)
    expect(spatialize(listener, at(-5, 0), 32).pan).toBeCloseTo(-1)
    // Turned around, the same voice changes ear.
    const turned = { ...listener, yaw: Math.PI }
    expect(spatialize(turned, at(5, 0), 32).pan).toBeCloseTo(-1)
  })

  it('is heard alike outside a run, and not without a body in one', () => {
    expect(spatialize(null, undefined, 32)).toEqual({ gain: 1, pan: 0 })
    expect(spatialize(listener, undefined, 32).gain).toBe(0)
  })
})
