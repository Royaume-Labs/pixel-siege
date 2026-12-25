import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import {
  coplanarPairs,
  separateCoplanarFaces,
  type BoxCube,
} from '../../../tools/weapons/coplanar-faces.ts'

const SOURCES = 'public/assets/models/weapons/sources'

const box = (
  name: string,
  from: BoxCube['from'],
  to: BoxCube['to'],
): BoxCube => ({ name, from, to })

describe('weapon model faces', () => {
  it('brings a flush detail in front of the body it sits on', () => {
    const cubes = [
      box('body', [0, 0, 0], [4, 2, 2]),
      box('rivet', [1, 1, 1], [2, 1.5, 2]),
    ]
    separateCoplanarFaces(cubes)
    expect(cubes[0]!.to[2]).toBe(2)
    expect(cubes[1]!.to[2]).toBe(2.025)
    expect(coplanarPairs(cubes)).toEqual([])
  })

  it('leaves no coplanar pair in any weapon source', () => {
    const sources = readdirSync(SOURCES).filter(
      (file) => file.endsWith('.bbmodel') && !file.endsWith('-rigged.bbmodel'),
    )
    expect(sources.length).toBeGreaterThan(50)
    const flickering = sources.flatMap((file) => {
      const model: { elements: BoxCube[] } = JSON.parse(
        readFileSync(`${SOURCES}/${file}`, 'utf8'),
      )
      return coplanarPairs(model.elements).map((pair) => `${file}: ${pair}`)
    })
    expect(flickering).toEqual([])
  })
})
