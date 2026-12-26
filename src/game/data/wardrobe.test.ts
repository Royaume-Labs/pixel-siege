import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import {
  decodeLook,
  DEFAULT_LOOK,
  encodeLook,
  fullLook,
  LOCKED_PIECES,
  WARDROBE_COLLECTIONS,
  wearableLook,
} from './wardrobe.ts'

function nodesOf(path: string) {
  const glb = readFileSync(`public/assets/models/${path}`)
  const json = JSON.parse(
    glb.subarray(20, 20 + glb.readUInt32LE(12)).toString(),
  ) as { nodes: { name: string }[] }
  return json.nodes.map(({ name }) => name)
}

describe('wardrobe', () => {
  it('has a model on a bone of the soldier for every piece', () => {
    const bones = new Set(nodesOf('character/player-soldier.glb'))
    for (const { file, pieces } of WARDROBE_COLLECTIONS) {
      const nodes = nodesOf(`wardrobe/${file}.glb`).filter((name) =>
        name.includes('__'),
      )
      for (const node of nodes) expect(bones).toContain(node.split('__')[1])
      const modelled = new Set(nodes.map((name) => name.split('__')[0]))
      expect([...modelled].sort()).toEqual(pieces.map(({ id }) => id).sort())
    }
  })

  it('dresses every outfit with pieces of the right slots', () => {
    for (const { outfits } of WARDROBE_COLLECTIONS) {
      for (const { pieces } of outfits) {
        expect(fullLook(pieces)).toEqual(pieces)
      }
    }
  })

  it('unlocks everything for now', () => {
    expect(LOCKED_PIECES.size).toBe(0)
  })

  it('keeps locked pieces off the player', () => {
    const locked = new Set(['casque_06'])
    expect(wearableLook({ casque: 'casque_06' }, locked).casque).toBe(
      DEFAULT_LOOK.casque,
    )
  })

  it('carries a look to the other machines', () => {
    const look = fullLook({ casque: 'pi_casque_01', dos: '' })
    expect(decodeLook(encodeLook(look))).toEqual(look)
    expect(decodeLook('nonsense')).toEqual({})
    expect(decodeLook('x,x,x,x,x,x,x,x')).toEqual(DEFAULT_LOOK)
  })
})
