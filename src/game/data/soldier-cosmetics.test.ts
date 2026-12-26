import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import {
  decodeLook,
  encodeLook,
  isMeshShown,
  SOLDIER_PARTS,
  soldierPartOf,
} from './soldier-cosmetics.ts'

const glb = readFileSync('public/assets/models/character/player-soldier.glb')
const json = JSON.parse(
  glb.subarray(20, 20 + glb.readUInt32LE(12)).toString(),
) as { nodes: { name: string; mesh?: number }[] }
const meshes = json.nodes
  .filter((node) => node.mesh !== undefined)
  .map((node) => node.name)

describe('soldier cosmetics', () => {
  it('gives every mesh of the soldier to exactly one part', () => {
    for (const name of meshes) {
      const owners = SOLDIER_PARTS.filter((part) => part.meshes.test(name))
      expect(owners, name).toHaveLength(1)
    }
  })

  it('leaves no part without a mesh', () => {
    const used = new Set(meshes.map((name) => soldierPartOf(name)?.id))
    expect(used.size).toBe(SOLDIER_PARTS.length)
  })

  it('takes off the removable parts only', () => {
    const look = { goggles: 'none', legs: 'none' }
    expect(isMeshShown('goggle_lens', look)).toBe(false)
    expect(isMeshShown('head_face', look)).toBe(true)
    expect(isMeshShown('pelvis', look)).toBe(true)
  })

  it('carries a look to the other machines', () => {
    const line = encodeLook({ vest: 'none', goggles: 'none', belt: 'base' })
    expect(line).toBe('goggles:none,vest:none')
    expect(decodeLook(line)).toEqual({ goggles: 'none', vest: 'none' })
    expect(decodeLook('legs:none,hat:none,vest:gold')).toEqual({})
  })
})
