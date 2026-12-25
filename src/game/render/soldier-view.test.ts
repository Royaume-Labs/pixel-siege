import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { SOLDIER_CLIPS } from './soldier-view.ts'

describe('SoldierView', () => {
  it('only names clips the soldier has', () => {
    const file = readFileSync(
      'public/assets/models/character/player-soldier.glb',
    )
    const { animations } = JSON.parse(
      file.subarray(20, 20 + file.readUInt32LE(12)).toString(),
    ) as { animations: { name: string }[] }
    const clips = new Set(animations.map(({ name }) => name))
    expect(
      Object.values(SOLDIER_CLIPS).filter((clip) => !clips.has(clip)),
    ).toEqual([])
  })
})
