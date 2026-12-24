import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CHEST_STYLES, ITEM_MODELS, styleOfTable } from '../data/loot-models.ts'
import { LootView } from './loot-view.ts'

const FOLDER = 'public/assets/models/loot/'

const chest = (state: string, type = 'ammo') => ({
  id: 2,
  x: 0,
  z: 0,
  content: { type, weaponId: 'rifle' },
  container: {
    state,
    definition: { openSeconds: 0.6, slots: [{ x: 0, y: 0.3, z: 0 }] },
  },
})
const viewer = { x: 0, z: 0 }

describe('loot models', () => {
  it('have their file, source and preview', () => {
    const chests = Object.values(CHEST_STYLES).map(({ model }) => model)
    for (const name of [...chests, ...Object.values(ITEM_MODELS)]) {
      for (const file of [
        `${name}.glb`,
        `sources/${name}.bbmodel`,
        `previews/${name}.png`,
      ]) {
        expect([file, existsSync(FOLDER + file)]).toEqual([file, true])
      }
    }
  })

  it('give every chest its three clips', () => {
    for (const { model } of Object.values(CHEST_STYLES)) {
      const glb = readFileSync(`${FOLDER}${model}.glb`)
      const json = glb.toString('utf8', 20, 20 + glb.readUInt32LE(12))
      const { animations } = JSON.parse(json) as {
        animations: { name: string }[]
      }
      expect(animations.map(({ name }) => name).sort()).toEqual([
        'closed',
        'open',
        'opening',
      ])
    }
  })

  it('pick the style of a loot table', () => {
    expect(styleOfTable('arsenal')).toBe('military')
    expect(styleOfTable()).toBe('wooden')
  })
})

describe('LootView', () => {
  it('shows each object and removes what is gone', () => {
    const view = new LootView({ heightAt: () => 2 })
    const pickups = [{ id: 1, kind: 'ammo', x: 0, y: 3, z: 0 }]
    view.update(0, { pickups, chests: [chest('closed')] }, viewer)
    expect(view.group.children).toHaveLength(2)

    view.update(0, { pickups: [], chests: [chest('open')] }, viewer)
    // The chest and, at its slot, what it holds.
    expect(view.group.children).toHaveLength(2)
    expect(view.group.children[1].position.y).toBeCloseTo(2.3)

    view.update(0, { pickups: [], chests: [] }, viewer)
    expect(view.group.children).toHaveLength(0)
  })

  it('hands the weapon of an open chest to the weapons view', () => {
    const view = new LootView({ heightAt: () => 0 })
    view.update(0, { pickups: [], chests: [chest('open', 'weapon')] }, viewer)
    expect(view.weapons.map(({ runtime }) => runtime.id)).toEqual(['rifle'])
    expect(view.group.children).toHaveLength(1)
  })
})
