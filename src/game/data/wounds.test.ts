import { ZOMBIES } from './zombies/index.ts'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { anatomyOf } from './wounds.ts'

const FOLDER = 'public/assets/models/enemies/'

/** Node names of the JSON chunk of a GLB file. */
function nodes(file: string) {
  const glb = readFileSync(FOLDER + file)
  const json = glb.toString('utf8', 20, 20 + glb.readUInt32LE(12))
  return (JSON.parse(json).nodes as { name: string }[]).map(({ name }) => name)
}

const MODELS = readdirSync(FOLDER)
  .filter((file) => file.endsWith('.glb'))
  .map((file) => ({ kind: file.slice(0, -4), bones: nodes(file) }))

describe('anatomies', () => {
  it('only aim at the parts the model has', () => {
    for (const { kind, bones } of MODELS) {
      // The zombies name their limbs their own way: see `zombies.test.ts`.
      if (kind in ZOMBIES) continue
      const anatomy = anatomyOf(kind)
      if (!anatomy) continue
      const has = (part: RegExp) => bones.some((bone) => part.test(bone))
      expect([kind, anatomy.head, anatomy.arms, anatomy.legs]).toEqual([
        kind,
        has(/^head$/),
        has(/^(arm_upper|wing|bit_claw)_/),
        has(/^(leg|spider)_/),
      ])
    }
  })

  it('gives every other body pieces to shed', () => {
    for (const { kind, bones } of MODELS) {
      if (anatomyOf(kind)) continue
      const pieces = bones.filter((bone) =>
        /^(bit|spin|seg)_(\d+|saw)$/.test(bone),
      )
      expect([kind, pieces.length > 0]).toEqual([kind, true])
    }
  })
})
