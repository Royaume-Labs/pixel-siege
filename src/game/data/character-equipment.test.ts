import { describe, expect, it } from 'vitest'
import {
  CHARACTER_EQUIPMENT,
  getCharacterEquipment,
  getEquippedEquipment,
  getMountOffset,
  validateEquipmentLoadout,
  toggleEquipment,
  validateEquipmentList,
} from './character-equipment.ts'
import { CHARACTER_SLOTS, getCharacterSlot } from './character-slots.ts'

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

  it('registers the tactical goggles in the head slot on the ears mount', () => {
    const goggles = getCharacterEquipment('tactical-goggles')

    expect(goggles).toMatchObject({
      id: 'tactical-goggles',
      assetId: 'CHARACTER_TACTICAL_GOGGLES',
      slot: 'head',
      attachPoint: 'attach_head_ears',
      model: 'models/character/tactical-goggles.glb',
      materials: ['frame_polymer', 'lens_glass', 'strap_fabric'],
      variants: [],
      conflictsWith: ['gas-mask'],
    })
    expect(Object.isFrozen(goggles)).toBe(true)
  })

  it('registers the tactical headset in the head slot on the ears mount', () => {
    const headset = getCharacterEquipment('tactical-headset')

    expect(headset).toMatchObject({
      id: 'tactical-headset',
      assetId: 'CHARACTER_TACTICAL_HEADSET',
      slot: 'head',
      attachPoint: 'attach_head_ears',
      model: 'models/character/tactical-headset.glb',
      materials: ['cushion_fabric', 'polymer_dark', 'metal_steel', 'led_green'],
      variants: [],
      conflictsWith: ['tactical-goggles', 'gas-mask'],
    })
    expect(Object.isFrozen(headset)).toBe(true)
  })

  it('registers the shemagh in the neck slot on the neck mount', () => {
    const shemagh = getCharacterEquipment('shemagh')

    expect(shemagh).toMatchObject({
      id: 'shemagh',
      assetId: 'CHARACTER_SHEMAGH',
      slot: 'neck',
      attachPoint: 'attach_neck',
      model: 'models/character/shemagh.glb',
      materials: ['cloth_woven', 'cloth_fold', 'cloth_fringe'],
      variants: [],
      conflictsWith: [],
    })
    expect(Object.isFrozen(shemagh)).toBe(true)
  })

  it('wears the shemagh with the face and head equipment', () => {
    expect(
      validateEquipmentLoadout({
        face: 'balaclava',
        head: 'tactical-headset',
        neck: 'shemagh',
      }),
    ).toEqual([])
    expect(
      validateEquipmentLoadout({ face: 'face-mask', neck: 'shemagh' }),
    ).toEqual([])
  })

  it('keeps one item in the neck slot', () => {
    expect(validateEquipmentLoadout({ neck: ['shemagh', 'shemagh'] })).toEqual([
      'slot "neck" accepts at most 1 item(s), got 2',
      'equipment "shemagh" is equipped more than once',
    ])
  })

  it('wears the tactical headset over the balaclava and the face mask', () => {
    expect(
      validateEquipmentLoadout({ face: 'balaclava', head: 'tactical-headset' }),
    ).toEqual([])
    expect(
      validateEquipmentLoadout({ face: 'face-mask', head: 'tactical-headset' }),
    ).toEqual([])
  })

  it('keeps the tactical headset out of the goggles slot', () => {
    expect(
      validateEquipmentLoadout({
        head: ['tactical-goggles', 'tactical-headset'],
      }),
    ).toEqual([
      'slot "head" accepts at most 1 item(s), got 2',
      'equipment "tactical-headset" conflicts with equipped equipment "tactical-goggles"',
    ])
  })

  it('wears the tactical goggles over the balaclava and the face mask', () => {
    expect(
      validateEquipmentLoadout({ face: 'balaclava', head: 'tactical-goggles' }),
    ).toEqual([])
    expect(
      validateEquipmentLoadout({ face: 'face-mask', head: 'tactical-goggles' }),
    ).toEqual([])
    expect(
      validateEquipmentLoadout({
        face: 'balaclava',
        head: ['tactical-goggles'],
      }),
    ).toEqual([])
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

  it('registers the night vision goggles in the head slot on the head mount', () => {
    const nvg = getCharacterEquipment('night-vision-goggles')

    expect(nvg).toMatchObject({
      id: 'night-vision-goggles',
      assetId: 'CHARACTER_NIGHT_VISION_GOGGLES',
      slot: 'head',
      attachPoint: 'attach_head',
      model: 'models/character/night-vision-goggles.glb',
      materials: ['polymer_dark', 'rubber_black', 'metal_steel', 'nvg_glass'],
      variants: [],
      conflictsWith: ['tactical-goggles', 'tactical-headset', 'gas-mask'],
    })
    expect(Object.isFrozen(nvg)).toBe(true)
  })

  it('wears the night vision goggles over the balaclava and the shemagh', () => {
    expect(
      validateEquipmentLoadout({
        face: 'balaclava',
        head: 'night-vision-goggles',
      }),
    ).toEqual([])
    expect(
      validateEquipmentLoadout({
        face: 'face-mask',
        head: 'night-vision-goggles',
        neck: 'shemagh',
      }),
    ).toEqual([])
  })

  it('keeps the night vision goggles out of the other head equipment', () => {
    expect(
      validateEquipmentLoadout({
        head: ['tactical-headset', 'night-vision-goggles'],
      }).length,
    ).toBe(2)
  })

  it('registers the gas mask in the face slot on the head mount', () => {
    const gasMask = getCharacterEquipment('gas-mask')

    expect(gasMask).toMatchObject({
      id: 'gas-mask',
      assetId: 'CHARACTER_GAS_MASK',
      slot: 'face',
      attachPoint: 'attach_head',
      model: 'models/character/gas-mask.glb',
      materials: [
        'rubber_charcoal',
        'lens_glass',
        'metal_steel',
        'canister_olive',
        'strap_fabric',
      ],
      variants: [],
      conflictsWith: [
        'balaclava',
        'face-mask',
        'tactical-goggles',
        'tactical-headset',
        'night-vision-goggles',
        'shemagh',
      ],
    })
    expect(Object.isFrozen(gasMask)).toBe(true)
  })

  it('wears the gas mask alone and rejects every face, head and neck cover', () => {
    expect(validateEquipmentLoadout({ face: 'gas-mask' })).toEqual([])

    const faceCover = validateEquipmentLoadout({
      face: ['balaclava', 'gas-mask'],
    })
    expect(faceCover.length).toBe(2)
    expect(faceCover[0]).toContain('accepts at most 1 item')
    expect(faceCover[1]).toContain('conflicts with equipped equipment')

    const headGear = validateEquipmentLoadout({
      face: 'gas-mask',
      head: 'tactical-headset',
    })
    expect(headGear).toEqual([
      'equipment "gas-mask" conflicts with equipped equipment "tactical-headset"',
    ])

    expect(
      validateEquipmentLoadout({ face: 'gas-mask', neck: 'shemagh' }),
    ).toEqual([
      'equipment "gas-mask" conflicts with equipped equipment "shemagh"',
    ])
  })

  it('registers the military helmet in the head slot on the head mount', () => {
    const helmet = getCharacterEquipment('military-helmet')

    expect(helmet).toMatchObject({
      id: 'military-helmet',
      assetId: 'CHARACTER_MILITARY_HELMET',
      slot: 'head',
      attachPoint: 'attach_head',
      model: 'models/character/military-helmet.glb',
      materials: [
        'shell_olive',
        'band_olive',
        'strap_webbing',
        'polymer_dark',
        'metal_steel',
        'liner_foam',
      ],
      variants: [],
      conflictsWith: [
        'tactical-goggles',
        'tactical-headset',
        'night-vision-goggles',
        'gas-mask',
      ],
    })
    expect(Object.isFrozen(helmet)).toBe(true)
  })

  it('wears the military helmet over the fabric face covers and the shemagh', () => {
    expect(validateEquipmentLoadout({ head: 'military-helmet' })).toEqual([])
    expect(
      validateEquipmentLoadout({
        face: 'balaclava',
        head: 'military-helmet',
        neck: 'shemagh',
      }),
    ).toEqual([])
    expect(
      validateEquipmentLoadout({
        face: 'face-mask',
        head: 'military-helmet',
      }),
    ).toEqual([])
  })

  it('keeps the military helmet out of the other head equipment', () => {
    for (const head of [
      'tactical-goggles',
      'tactical-headset',
      'night-vision-goggles',
    ]) {
      expect(
        validateEquipmentLoadout({ head: ['military-helmet', head] }).length,
      ).toBe(2)
    }
    expect(
      validateEquipmentLoadout({
        face: 'gas-mask',
        head: 'military-helmet',
      }),
    ).toEqual([
      'equipment "military-helmet" conflicts with equipped equipment "gas-mask"',
    ])
  })

  it('registers the tactical helmet in the head slot on the head mount', () => {
    const helmet = getCharacterEquipment('tactical-helmet')

    expect(helmet).toMatchObject({
      id: 'tactical-helmet',
      assetId: 'CHARACTER_TACTICAL_HELMET',
      slot: 'head',
      attachPoint: 'attach_head',
      model: 'models/character/tactical-helmet.glb',
      materials: [
        'shell_olive',
        'rail_polymer',
        'metal_steel',
        'velcro_loop',
        'strap_webbing',
        'liner_foam',
      ],
      variants: [],
      conflictsWith: [
        'military-helmet',
        'tactical-goggles',
        'tactical-headset',
        'night-vision-goggles',
        'gas-mask',
      ],
    })
    expect(Object.isFrozen(helmet)).toBe(true)
  })

  it('wears the tactical helmet over the fabric face covers and the shemagh', () => {
    expect(validateEquipmentLoadout({ head: 'tactical-helmet' })).toEqual([])
    expect(
      validateEquipmentLoadout({
        face: 'balaclava',
        head: 'tactical-helmet',
        neck: 'shemagh',
      }),
    ).toEqual([])
    expect(
      validateEquipmentLoadout({
        face: 'face-mask',
        head: 'tactical-helmet',
      }),
    ).toEqual([])
  })

  it('keeps the tactical helmet out of the other head equipment', () => {
    for (const head of [
      'military-helmet',
      'tactical-goggles',
      'tactical-headset',
      'night-vision-goggles',
    ]) {
      expect(
        validateEquipmentLoadout({ head: ['tactical-helmet', head] }).length,
      ).toBe(2)
    }
    expect(
      validateEquipmentLoadout({
        face: 'gas-mask',
        head: 'tactical-helmet',
      }),
    ).toEqual([
      'equipment "tactical-helmet" conflicts with equipped equipment "gas-mask"',
    ])
  })
  it('registers the military cap in the head slot on the head mount', () => {
    const cap = getCharacterEquipment('military-cap')

    expect(cap).toMatchObject({
      id: 'military-cap',
      assetId: 'CHARACTER_MILITARY_CAP',
      slot: 'head',
      attachPoint: 'attach_head',
      model: 'models/character/military-cap.glb',
      materials: [
        'cap_olive',
        'band_olive',
        'visor_dark',
        'strap_webbing',
        'metal_steel',
        'badge_brass',
      ],
      variants: [],
      conflictsWith: [
        'balaclava',
        'military-helmet',
        'tactical-helmet',
        'tactical-goggles',
        'tactical-headset',
        'night-vision-goggles',
        'gas-mask',
      ],
    })
    expect(Object.isFrozen(cap)).toBe(true)
  })

  it('wears the military cap with the face mask and the shemagh', () => {
    expect(validateEquipmentLoadout({ head: 'military-cap' })).toEqual([])
    expect(
      validateEquipmentLoadout({
        face: 'face-mask',
        head: 'military-cap',
        neck: 'shemagh',
      }),
    ).toEqual([])
  })

  it('keeps the military cap out of the helmets, the head gear and the cloth covers', () => {
    for (const head of [
      'military-helmet',
      'tactical-helmet',
      'tactical-goggles',
      'tactical-headset',
      'night-vision-goggles',
    ]) {
      expect(
        validateEquipmentLoadout({ head: ['military-cap', head] }).length,
      ).toBe(2)
    }
    expect(
      validateEquipmentLoadout({
        face: 'balaclava',
        head: 'military-cap',
      }),
    ).toEqual([
      'equipment "military-cap" conflicts with equipped equipment "balaclava"',
    ])
    expect(
      validateEquipmentLoadout({
        face: 'gas-mask',
        head: 'military-cap',
      }),
    ).toEqual([
      'equipment "military-cap" conflicts with equipped equipment "gas-mask"',
    ])
  })

  it('registers the beanie in the head slot on the head mount', () => {
    const beanie = getCharacterEquipment('beanie')

    expect(beanie).toMatchObject({
      id: 'beanie',
      assetId: 'CHARACTER_BEANIE',
      slot: 'head',
      attachPoint: 'attach_head',
      model: 'models/character/beanie.glb',
      materials: ['cuff_rib', 'knit_olive', 'label_tan'],
      variants: [],
      conflictsWith: [
        'balaclava',
        'military-cap',
        'military-helmet',
        'tactical-helmet',
        'tactical-goggles',
        'tactical-headset',
        'night-vision-goggles',
        'gas-mask',
      ],
    })
    expect(Object.isFrozen(beanie)).toBe(true)
  })

  it('wears the beanie with the face mask and the shemagh', () => {
    expect(validateEquipmentLoadout({ head: 'beanie' })).toEqual([])
    expect(
      validateEquipmentLoadout({
        face: 'face-mask',
        head: 'beanie',
        neck: 'shemagh',
      }),
    ).toEqual([])
  })

  it('keeps the beanie out of the other head gear and the cloth covers', () => {
    for (const head of [
      'military-cap',
      'military-helmet',
      'tactical-helmet',
      'tactical-goggles',
      'tactical-headset',
      'night-vision-goggles',
    ]) {
      expect(validateEquipmentLoadout({ head: ['beanie', head] }).length).toBe(
        2,
      )
    }
    expect(
      validateEquipmentLoadout({
        face: 'balaclava',
        head: 'beanie',
      }),
    ).toEqual([
      'equipment "beanie" conflicts with equipped equipment "balaclava"',
    ])
    expect(
      validateEquipmentLoadout({
        face: 'gas-mask',
        head: 'beanie',
      }),
    ).toEqual([
      'equipment "beanie" conflicts with equipped equipment "gas-mask"',
    ])
  })
})

describe('toggleEquipment', () => {
  it('puts an item on and takes it off', () => {
    expect(toggleEquipment([], 'balaclava')).toEqual(['balaclava'])
    expect(toggleEquipment(['balaclava'], 'balaclava')).toEqual([])
  })

  it('keeps every reachable loadout valid', () => {
    let worn: readonly string[] = []
    for (const { id } of CHARACTER_EQUIPMENT) {
      worn = toggleEquipment(worn, id)
      expect(validateEquipmentList(worn)).toEqual([])
      expect(worn).toContain(id)
    }
  })
})

describe('radio unit offset', () => {
  it('sits back on the chest when no vest is worn', () => {
    expect(getMountOffset('radio-unit', ['radio-unit'])[2]).toBeGreaterThan(0)
    expect(getMountOffset('radio-unit', ['plate-carrier'])).toEqual([0, 0, 0])
  })
})
