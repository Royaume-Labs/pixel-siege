import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { ZOMBIES } from './zombies/index.ts'

function model(kind: string) {
  const file = readFileSync(`public/assets/models/enemies/${kind}.glb`)
  return JSON.parse(
    file.subarray(20, 20 + file.readUInt32LE(12)).toString(),
  ) as { nodes: { name: string }[]; animations: { name: string }[] }
}

describe('zombies', () => {
  it.each(Object.entries(ZOMBIES))(
    '%s only names clips its model has',
    (kind, spec) => {
      const { nodes, animations } = model(kind)
      const clips = new Set(animations.map(({ name }) => name))
      const { idle, move, death, headshot } = spec.clips
      const named = [
        ...spec.attacks.map(({ clip }) => clip),
        ...move.map(({ clip }) => clip),
        ...idle,
        ...death,
        headshot,
        ...('crawl' in spec.clips ? [spec.clips.crawl!] : []),
        spec.clips.emerge ?? 'emerge_from_ground',
        spec.clips.hit ?? 'hit_front',
        ...('dormant' in spec.clips ? [spec.clips.dormant!] : []),
      ]
      expect(named.filter((clip) => !clips.has(clip))).toEqual([])
      expect(nodes.map(({ name }) => name)).toEqual(
        expect.arrayContaining(['head', 'arm_left', 'arm_right']),
      )
    },
  )

  it.each(Object.entries(ZOMBIES))('%s lands within each blow', (_, spec) => {
    for (const { hitAt, duration } of spec.attacks) {
      expect(hitAt).toBeLessThan(duration)
    }
  })

  it('sends the victim of an uppercut a few metres up', () => {
    const { launch } = ZOMBIES['zombie-mutant'].attacks.find(
      ({ clip }) => clip === 'uppercut',
    )!
    const height = launch ** 2 / (2 * 25)
    expect(height).toBeGreaterThan(2)
    expect(height).toBeLessThan(3)
  })
})
