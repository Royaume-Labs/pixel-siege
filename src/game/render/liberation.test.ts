import { PerspectiveCamera } from 'three'
import { describe, expect, it } from 'vitest'

import { Liberation } from '@/game/render/liberation'

describe('the liberation of the kingdom', () => {
  it('waits for the king to have been met and to fall', () => {
    const liberation = new Liberation()
    const shares: number[] = []
    const view = {
      liberate: (share: number) => shares.push(share),
    }
    const camera = new PerspectiveCamera()

    liberation.update(10, null, camera, [view])
    liberation.update(10, true, camera, [view])
    expect(shares).toEqual([])

    liberation.update(1, false, camera, [view])
    expect(liberation.filming).toBe(false)
    liberation.update(8, false, camera, [view])
    expect(liberation.filming).toBe(true)
    expect(shares.at(-1)).toBe(1)
    expect(camera.position.y).toBeGreaterThan(40)
  })
})
