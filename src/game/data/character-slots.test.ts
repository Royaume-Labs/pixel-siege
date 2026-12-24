import { describe, expect, it } from 'vitest'
import {
  CHARACTER_SLOTS,
  CHARACTER_SLOT_IDS,
  getCharacterSlot,
  getFilledSlots,
  isEquipmentEquipped,
  validateCharacterLoadout,
} from './character-slots.ts'

const TEST_EQUIPMENT = [
  {
    id: 'helmet',
    slot: 'head',
    attachPoint: 'attach_head',
    conflictsWith: [],
  },
  {
    id: 'balaclava',
    slot: 'face',
    attachPoint: 'attach_head',
    conflictsWith: [],
  },
  {
    id: 'gas-mask',
    slot: 'face',
    attachPoint: 'attach_head_face',
    conflictsWith: ['goggles'],
  },
  {
    id: 'goggles',
    slot: 'face',
    attachPoint: 'attach_head_face',
    conflictsWith: [],
  },
  {
    id: 'bad-mount',
    slot: 'face',
    attachPoint: 'attach_belt',
    conflictsWith: [],
  },
  {
    id: 'patch-a',
    slot: 'patches',
    attachPoint: 'attach_vest',
    conflictsWith: [],
  },
  {
    id: 'patch-b',
    slot: 'patches',
    attachPoint: 'attach_arm_right',
    conflictsWith: [],
  },
]

describe('character slots', () => {
  it('declares the fourteen equipment slots with unique ids', () => {
    const ids = CHARACTER_SLOTS.map((slot) => slot.id)

    expect(ids).toEqual(Object.values(CHARACTER_SLOT_IDS))
    expect(new Set(ids).size).toBe(ids.length)
    expect(Object.isFrozen(CHARACTER_SLOTS)).toBe(true)
  })

  it('gives every slot mount bones and a positive capacity', () => {
    for (const slot of CHARACTER_SLOTS) {
      expect(slot.attachPoints.length, slot.id).toBeGreaterThan(0)
      expect(slot.capacity, slot.id).toBeGreaterThanOrEqual(1)
      expect(Object.isFrozen(slot.attachPoints), slot.id).toBe(true)
    }
  })

  it('rejects unknown slots', () => {
    expect(() => getCharacterSlot('hat')).toThrow(RangeError)
    expect(getCharacterSlot('face').attachPoints).toContain('attach_head')
  })

  it('accepts a compatible loadout', () => {
    expect(
      validateCharacterLoadout(
        { head: 'helmet', face: 'balaclava', patches: ['patch-a', 'patch-b'] },
        TEST_EQUIPMENT,
      ),
    ).toEqual([])
  })

  it('reports unknown slots, unknown equipment and wrong slots', () => {
    const errors = validateCharacterLoadout(
      { hat: 'helmet', face: 'balaclava', head: 'goggles', vest: 'nope' },
      TEST_EQUIPMENT,
    )

    expect(errors).toContain('unknown slot "hat"')
    expect(errors).toContain(
      'equipment "goggles" belongs to slot "face", not "head"',
    )
    expect(errors).toContain('slot "vest": unknown equipment "nope"')
  })

  it('enforces the slot capacity', () => {
    const errors = validateCharacterLoadout(
      { face: ['balaclava', 'goggles'] },
      TEST_EQUIPMENT,
    )

    expect(errors).toEqual(['slot "face" accepts at most 1 item(s), got 2'])
  })

  it('rejects an attach point outside the slot mounts', () => {
    expect(
      validateCharacterLoadout({ face: 'bad-mount' }, TEST_EQUIPMENT),
    ).toEqual([
      'equipment "bad-mount" attaches to "attach_belt", not allowed in slot "face"',
    ])
  })

  it('reports an equipment id equipped twice', () => {
    const errors = validateCharacterLoadout(
      { face: 'balaclava', head: 'helmet', patches: ['patch-a', 'patch-a'] },
      TEST_EQUIPMENT,
    )

    expect(errors).toEqual(['equipment "patch-a" is equipped more than once'])
  })

  it('reports a conflict declared on both sides only once', () => {
    const equipment = TEST_EQUIPMENT.map((item) =>
      item.id === 'goggles' ? { ...item, conflictsWith: ['gas-mask'] } : item,
    )
    const errors = validateCharacterLoadout(
      { face: ['gas-mask', 'goggles'] },
      equipment,
    )

    expect(errors.filter((error) => error.includes('conflicts'))).toHaveLength(
      1,
    )
  })

  it('reports a conflict declared on one side only', () => {
    const errors = validateCharacterLoadout(
      { face: ['gas-mask', 'goggles'] },
      TEST_EQUIPMENT,
    )

    expect(errors).toContain(
      'equipment "gas-mask" conflicts with equipped equipment "goggles"',
    )
    expect(errors.filter((error) => error.includes('conflicts'))).toHaveLength(
      1,
    )
  })

  it('rejects malformed loadouts', () => {
    // @ts-expect-error -- deliberately invalid loadout
    expect(validateCharacterLoadout(null, TEST_EQUIPMENT)).toEqual([
      'loadout must be an object keyed by slot id',
    ])
    // @ts-expect-error -- deliberately invalid loadout
    expect(validateCharacterLoadout([], TEST_EQUIPMENT)).toEqual([
      'loadout must be an object keyed by slot id',
    ])
  })

  it('reports equipped items and filled slots', () => {
    const loadout = { face: 'balaclava', patches: [] }

    expect(isEquipmentEquipped(loadout, 'balaclava')).toBe(true)
    expect(isEquipmentEquipped(loadout, 'helmet')).toBe(false)
    expect(getFilledSlots(loadout)).toEqual(['face'])
  })
})
