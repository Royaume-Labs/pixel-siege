import { describe, expect, it } from 'vitest'
import {
  CHARACTER_EQUIPMENT,
  getCharacterEquipment,
  getEquippedEquipment,
  validateEquipmentLoadout,
} from './character-equipment.js'
import { CHARACTER_SLOTS, getCharacterSlot } from './character-slots.js'

describe('character equipment catalogue', () => {
  it('registers the balaclava in the face slot on the head mount', () => {
    const balaclava = getCharacterEquipment('balaclava')

    expect(balaclava).toMatchObject({
      id: 'balaclava',
      assetId: 'CHARACTER_BALACLAVA',
      slot: 'face',
      attachPoint: 'attach_head',
      model: 'models/character/balaclava.glb',
      materials: ['fabric_black', 'fabric_rib'],
      variants: [],
      conflictsWith: [],
    })
    expect(Object.isFrozen(balaclava)).toBe(true)
  })

  it('keeps every entry on a valid slot, mount and model path', () => {
    for (const equipment of CHARACTER_EQUIPMENT) {
      const slot = getCharacterSlot(equipment.slot)

      expect(slot.attachPoints, equipment.id).toContain(equipment.attachPoint)
      expect(equipment.model, equipment.id).toBe(
        `models/character/${equipment.id}.glb`,
      )
      expect(equipment.materials.length, equipment.id).toBeGreaterThan(0)
    }
    expect(new Set(CHARACTER_EQUIPMENT.map((item) => item.id)).size).toBe(
      CHARACTER_EQUIPMENT.length,
    )
  })

  it('declares variants as texture swaps on the same model', () => {
    for (const equipment of CHARACTER_EQUIPMENT) {
      for (const variant of equipment.variants) {
        for (const material of Object.keys(variant.textures)) {
          expect(equipment.materials, equipment.id).toContain(material)
        }
      }
    }
  })

  it('validates a loadout against the real catalogue', () => {
    expect(validateEquipmentLoadout({ face: 'balaclava' })).toEqual([])
    expect(validateEquipmentLoadout({ head: 'balaclava' })).toEqual([
      'equipment "balaclava" belongs to slot "face", not "head"',
    ])
  })

  it('resolves the equipped definitions', () => {
    expect(getEquippedEquipment({ face: 'balaclava' })).toEqual([
      getCharacterEquipment('balaclava'),
    ])
    expect(getEquippedEquipment({})).toEqual([])
    expect(() => getCharacterEquipment('helmet')).toThrow(RangeError)
  })

  it('covers the catalogue slots', () => {
    const slotIds = new Set(CHARACTER_SLOTS.map((slot) => slot.id))

    expect(slotIds.has('face')).toBe(true)
  })
})
