import { existsSync } from 'node:fs'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { CRATER_LOOKS, CRATER_TUNING } from '../data/craters.ts'
import { CraterMarks } from './crater-marks.ts'

describe('CraterMarks', () => {
  it('has the textures of every surface', () => {
    for (const look of Object.values(CRATER_LOOKS)) {
      for (const name of Object.values(look)) {
        expect(existsSync(`public/assets/textures/${name}.png`)).toBe(true)
      }
    }
  })

  it('keeps the marks of the latest blasts only', () => {
    const marks = new CraterMarks({ heightAt: () => 2 })
    for (let i = 0; i < CRATER_TUNING.kept + 5; i++) {
      marks.add({ x: i, z: 0, radius: 3, surface: 'soil' })
    }
    const rubble = marks.group.children.filter(
      (child) => child instanceof THREE.InstancedMesh,
    )
    // A floor and its marks for each blast, and one batch of rubble.
    expect(marks.group.children).toHaveLength(CRATER_TUNING.kept * 2 + 1)
    expect(rubble).toHaveLength(1)
    marks.dispose()
    expect(marks.group.children).toHaveLength(0)
  })
})
