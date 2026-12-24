import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isDismemberable } from './wounds.ts'

const FOLDER = 'public/assets/models/enemies/'
const LIMBS = [
  'head',
  'arm_upper_right',
  'arm_upper_left',
  'leg_upper_right',
  'leg_upper_left',
]

/** Node names of the JSON chunk of a GLB file. */
function nodes(file: string) {
  const glb = readFileSync(FOLDER + file)
  const json = glb.toString('utf8', 20, 20 + glb.readUInt32LE(12))
  return (JSON.parse(json).nodes as { name: string }[]).map(({ name }) => name)
}

describe('dismemberable kinds', () => {
  it('takes apart exactly the models with every limb', () => {
    for (const file of readdirSync(FOLDER)) {
      if (!file.endsWith('.glb')) continue
      const names = new Set(nodes(file))
      expect([file, isDismemberable(file.slice(0, -4))]).toEqual([
        file,
        LIMBS.every((bone) => names.has(bone)),
      ])
    }
  })
})
