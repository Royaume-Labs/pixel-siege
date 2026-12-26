import * as THREE from 'three'
import { describe, expect, it } from 'vitest'

import { dressSoldier } from './soldier-look.ts'
import type { ModelSource } from './model-factory.ts'

function collection() {
  const object = new THREE.Group()

  for (const name of ['casque_01__head', 'casque_02__head']) {
    const node = new THREE.Object3D()
    node.name = name
    object.add(node)
  }

  return object
}

const models = {
  create: async () => ({ object: collection() }),
} as unknown as ModelSource

describe('dressSoldier', () => {
  it('hangs the chosen piece and takes the former one off', async () => {
    const root = new THREE.Group()
    const head = new THREE.Object3D()
    head.name = 'head'
    root.add(head)
    const names = () => head.children.map(({ name }) => name)

    await dressSoldier(root, {}, models)
    expect(names()).toEqual(['casque_01__head'])
    const slow = dressSoldier(root, { casque: 'casque_01' }, models)
    await dressSoldier(root, { casque: 'casque_02' }, models)
    await slow
    expect(names()).toEqual(['casque_02__head'])
    await dressSoldier(root, { casque: '' }, models)
    expect(names()).toEqual([])
  })
})
