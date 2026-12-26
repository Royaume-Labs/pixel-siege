import { describe, expect, it } from 'vitest'

import { World } from '../world.ts'
import { propBoxes } from './colliders.ts'
import { inCity } from './ground.ts'
import { KingdomMap } from './kingdom-map.ts'
import { planKingdom } from './plan.ts'

const { props } = planKingdom()

describe('kingdom dressing', () => {
  it('stands at the same places for everybody', () => {
    expect(planKingdom().props).toEqual(props)
    expect(props.length).toBeGreaterThan(3000)
  })

  it('leaves 4 m free in the middle of the streets around the square', () => {
    const boxes = propBoxes(props)
    const blocked: string[] = []
    for (let k = -5; k <= 4; k++) {
      const line = k * 56 + 28
      for (let u = -250; u <= 250; u += 2) {
        // The square, the quarters and their walls are not streets.
        const open = Math.abs(u) > 70 && Math.abs(line) > 70
        if (!open || !inCity(line, u, -20) || u < -100) continue
        if (line > 60 && line < 180 && u < 80) continue
        if (line < -100 && line > -220 && u < 70) continue
        for (const b of boxes)
          if (
            b.miny < 1.5 &&
            b.maxx > line - 2 &&
            b.minx < line + 2 &&
            b.maxz > u &&
            b.minz < u + 2
          )
            blocked.push(`${line},${u}`)
      }
    }
    expect(blocked).toEqual([])
  })

  it('keeps the spawn free', () => {
    const world = new World({ generator: new KingdomMap() })
    world.regenerate('ROYAUME-001')
    const { x, z } = world.spawn
    expect(world.collideCircle({ x, z }, 2, 0, 1.78).hit).toBe(false)
  })
})
