import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import {
  EQUIPMENT,
  coplanarPairs,
  type BoxCube,
} from '../../../tools/weapons/coplanar-faces.ts'

const SOURCES = 'public/assets/models/character/sources'

describe('equipment model faces', () => {
  it('leaves no coplanar pair in any equipment source', () => {
    const sources = [SOURCES, `${SOURCES}/female`].flatMap((directory) =>
      readdirSync(directory)
        .filter(
          (f) => f.endsWith('.bbmodel') && !f.startsWith('character-base'),
        )
        .map((f) => `${directory}/${f}`),
    )
    expect(sources.length).toBeGreaterThan(120)
    const flickering = sources.flatMap((path) => {
      const model: { elements: (BoxCube & { rotation?: number[] })[] } =
        JSON.parse(readFileSync(path, 'utf8'))
      const cubes = model.elements.filter(
        (e) => e.from && !e.rotation?.some(Boolean),
      )
      return coplanarPairs(cubes, EQUIPMENT).map((pair) => `${path}: ${pair}`)
    })
    expect(flickering).toEqual([])
  })
})
