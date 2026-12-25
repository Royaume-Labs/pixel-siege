import { existsSync } from 'node:fs'
import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  CHARACTER_EQUIPMENT,
  validateEquipmentList,
} from '../data/character-equipment.ts'
import { createCharacterModelFactory } from './character-test-helper.ts'
import { PlayerCharacterView } from './character-view.ts'
import type { RigEquipment } from './character-equipment-view.ts'

async function dressed(ids: readonly string[]) {
  const { modelFactory } = await createCharacterModelFactory()
  const view = new PlayerCharacterView({ modelFactory })
  await view.setEquipment(ids)
  return view
}

function centre(node: THREE.Object3D<THREE.Object3DEventMap>) {
  return new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3())
}

describe('character equipment view', () => {
  it('mounts every item of the catalogue on the rig', async () => {
    const { modelFactory } = await createCharacterModelFactory()
    const view = new PlayerCharacterView({ modelFactory })

    for (const { id } of CHARACTER_EQUIPMENT) {
      await view.setEquipment([id])
      expect(view.equipment[1].segments.length, id).toBeGreaterThan(0)
    }
    view.dispose()
  }, 60_000)

  it('keeps a mounted item where it was modelled and lets it follow its bone', async () => {
    const view = await dressed(['military-helmet'])
    const [{ node, bone }] = view.equipment[1].segments
    view.thirdPerson!.root.updateMatrixWorld(true)
    const rest = centre(node)

    expect(bone).toBe('attach_head')
    expect(rest.y).toBeGreaterThan(1.6)

    view.thirdPerson!.setBoneOffset('hips', 0, -0.5, 0)
    view.thirdPerson!.root.updateMatrixWorld(true)
    expect(centre(node).y).toBeCloseTo(rest.y - 0.5, 3)
    view.dispose()
  })

  it('hides head items in first person and the base feet under boots', async () => {
    const view = await dressed(['beanie', 'combat-boots'])
    const [fps, tps] = view.equipment

    fps.update(true, true)
    tps.update(false, true)

    const head = (worn: RigEquipment) =>
      worn.segments.find(({ bone }) => bone === 'attach_head')!.node
    expect(head(fps).visible).toBe(false)
    expect(head(tps).visible).toBe(true)
    expect(view.thirdPerson!.isRegionVisible('feet')).toBe(false)
    await view.setEquipment([])
    expect(view.thirdPerson!.isRegionVisible('feet')).toBe(true)
    view.dispose()
  })

  it('hides packs in first person only', async () => {
    const view = await dressed(['assault-backpack'])
    const [fps, tps] = view.equipment

    fps.update(true, true)
    tps.update(false, true)

    expect(fps.segments.every(({ node }) => !node.visible)).toBe(true)
    expect(tps.segments.every(({ node }) => node.visible)).toBe(true)
    view.dispose()
  })

  it('mounts the female fit on a female body', async () => {
    const { modelFactory } = await createCharacterModelFactory()
    const create = vi.spyOn(modelFactory, 'create')
    const view = new PlayerCharacterView({ modelFactory, body: 'female' })

    await view.setEquipment(['combat-shirt'])

    expect(create.mock.calls.map(([id]) => id)).toContain(
      'CHARACTER_COMBAT_SHIRT_FEMALE',
    )
    view.dispose()
  })

  it('refuses items that cannot be worn together', () => {
    expect(validateEquipmentList(['beanie', 'field-hat'])).not.toEqual([])
    expect(validateEquipmentList(['combat-shirt', 'combat-boots'])).toEqual([])
  })

  it('puts the arm pieces on the arms of a weapon', async () => {
    const view = await dressed(['tactical-watch', 'beanie'])
    const { modelFactory } = await createCharacterModelFactory()
    const other = new PlayerCharacterView({ modelFactory })
    await other.load()
    const arms = other.firstPerson!.root
    // A weapon holds its arms wherever it likes: the piece must not mind.
    arms.getObjectByName('hand_left')!.position.z -= 0.4

    const worn = await view.dressArms(arms)
    expect(worn.segments.map(({ bone }) => bone)).toEqual(['hand_left'])
    expect(worn.segments[0].node.position.length()).toBeLessThan(0.05)
    worn.dispose()
    view.dispose()
    other.dispose()
  })

  it('has a bitmap for every texture variant', () => {
    for (const { id, variants } of CHARACTER_EQUIPMENT) {
      for (const { textures } of variants) {
        for (const file of Object.values(textures)) {
          const path = `public/assets/textures/character/${id}/${file}`
          expect(existsSync(path), path).toBe(true)
        }
      }
    }
  })
})
