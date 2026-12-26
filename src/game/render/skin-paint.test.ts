import { describe, expect, it } from 'vitest'
import { paintSkin } from './skin-paint.ts'

const texture = () =>
  new Uint8ClampedArray(
    Array.from({ length: 64 * 64 }, (_, at) =>
      at % 64 === 0 ? [0, 0, 0, 0] : [220, 120, 30, 255],
    ).flat(),
  )

describe('paintSkin', () => {
  it('repaints what is there and leaves the holes', () => {
    const pixels = texture()
    expect(paintSkin(pixels, 64, 'rare', 1)).toBeNull()
    expect(pixels.slice(0, 4)).toEqual(new Uint8ClampedArray(4))
    expect(pixels).not.toEqual(texture())
  })

  it('makes epic and legendary skins shine', () => {
    for (const rarity of ['epic', 'legendary'] as const) {
      expect(paintSkin(texture(), 64, rarity, 3)).not.toBeNull()
    }
  })
})
