import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * Slot identifiers of the modular character equipment system. An equipment
 * item declares the slot it occupies and the mount bone it attaches to; two
 * items can only share a slot when its capacity allows it (`patches`).
 */
export const CHARACTER_SLOT_IDS = Object.freeze({
  HEAD: 'head',
  HEAD_COVER: 'head-cover',
  FACE: 'face',
  NECK: 'neck',
  TORSO: 'torso',
  VEST: 'vest',
  BACK: 'back',
  BELT: 'belt',
  ARMS: 'arms',
  HANDS: 'hands',
  LEGS: 'legs',
  KNEES: 'knees',
  FEET: 'feet',
  PATCHES: 'patches',
})

/**
 * Slot table of the character equipment system, in catalogue order.
 *
 * - `attachPoints`: mount bones of the `character-base` rig (`docs/character-rig.md`)
 *   an item of this slot may declare. The first entry is the canonical mount.
 *   Clothing also declares the rig bones its segments follow.
 * - `capacity`: number of items the slot accepts at once. Slots holding
 *   several items keep same-family ones apart through `conflictsWith`.
 *
 * Slot compatibility rules (which items may coexist across slots) live on the
 * equipment definitions as `conflictsWith`, checked symmetrically by
 * `validateCharacterLoadout`.
 *
 * @type {readonly {id: string, attachPoints: readonly string[], capacity: number}[]}
 */
export const CHARACTER_SLOTS: readonly { id: string; attachPoints: readonly string[]; capacity: number }[] = deepFreeze([
  {
    id: CHARACTER_SLOT_IDS.HEAD,
    attachPoints: ['attach_head', 'attach_head_ears'],
    capacity: 1,
  },
  {
    id: CHARACTER_SLOT_IDS.HEAD_COVER,
    attachPoints: ['attach_head'],
    capacity: 1,
  },
  {
    id: CHARACTER_SLOT_IDS.FACE,
    attachPoints: ['attach_head', 'attach_head_face'],
    capacity: 1,
  },
  {
    id: CHARACTER_SLOT_IDS.NECK,
    attachPoints: ['attach_neck', 'chest'],
    capacity: 1,
  },
  {
    id: CHARACTER_SLOT_IDS.TORSO,
    attachPoints: [
      'attach_vest',
      'chest',
      'spine',
      'hips',
      'arm_upper_left',
      'arm_upper_right',
      'arm_lower_left',
      'arm_lower_right',
    ],
    capacity: 2,
  },
  {
    id: CHARACTER_SLOT_IDS.VEST,
    attachPoints: [
      'attach_vest',
      'chest',
      'spine',
      'hips',
      'arm_upper_left',
      'arm_upper_right',
      'arm_lower_left',
      'arm_lower_right',
    ],
    capacity: 8,
  },
  {
    id: CHARACTER_SLOT_IDS.BACK,
    attachPoints: ['attach_back', 'attach_vest', 'chest'],
    capacity: 3,
  },
  {
    id: CHARACTER_SLOT_IDS.BELT,
    attachPoints: [
      'attach_belt',
      'attach_hip_left',
      'attach_hip_right',
      'hips',
      'leg_upper_left',
      'leg_upper_right',
    ],
    capacity: 12,
  },
  {
    id: CHARACTER_SLOT_IDS.ARMS,
    attachPoints: [
      'attach_shoulder_left',
      'attach_shoulder_right',
      'attach_arm_left',
      'attach_arm_right',
      'attach_wrist_left',
      'attach_wrist_right',
      'arm_upper_left',
      'arm_upper_right',
      'arm_lower_left',
      'arm_lower_right',
      'hand_left',
      'hand_right',
    ],
    capacity: 8,
  },
  {
    id: CHARACTER_SLOT_IDS.HANDS,
    attachPoints: [
      'attach_wrist_left',
      'attach_wrist_right',
      'hand_left',
      'hand_right',
      'f_index_1_left',
      'f_index_1_right',
      'f_index_2_left',
      'f_index_2_right',
      'f_index_3_left',
      'f_index_3_right',
      'f_middle_1_left',
      'f_middle_1_right',
      'f_middle_2_left',
      'f_middle_2_right',
      'f_middle_3_left',
      'f_middle_3_right',
      'f_ring_1_left',
      'f_ring_1_right',
      'f_ring_2_left',
      'f_ring_2_right',
      'f_ring_3_left',
      'f_ring_3_right',
      'f_pinky_1_left',
      'f_pinky_1_right',
      'f_pinky_2_left',
      'f_pinky_2_right',
      'f_pinky_3_left',
      'f_pinky_3_right',
      'thumb_1_left',
      'thumb_1_right',
      'thumb_2_left',
      'thumb_2_right',
      'thumb_3_left',
      'thumb_3_right',
    ],
    capacity: 1,
  },
  {
    id: CHARACTER_SLOT_IDS.LEGS,
    attachPoints: [
      'attach_hip_left',
      'attach_hip_right',
      'attach_leg_left',
      'attach_leg_right',
      'hips',
      'leg_upper_left',
      'leg_upper_right',
      'leg_lower_left',
      'leg_lower_right',
    ],
    capacity: 4,
  },
  {
    id: CHARACTER_SLOT_IDS.KNEES,
    attachPoints: [
      'attach_knee_left',
      'attach_knee_right',
      'leg_lower_left',
      'leg_lower_right',
    ],
    capacity: 1,
  },
  {
    id: CHARACTER_SLOT_IDS.FEET,
    attachPoints: [
      'attach_foot_left',
      'attach_foot_right',
      'foot_left',
      'foot_right',
      'toe_left',
      'toe_right',
    ],
    capacity: 1,
  },
  {
    id: CHARACTER_SLOT_IDS.PATCHES,
    attachPoints: [
      'attach_vest',
      'attach_back',
      'attach_shoulder_left',
      'attach_shoulder_right',
      'attach_arm_left',
      'attach_arm_right',
      'chest',
      'arm_upper_left',
      'arm_upper_right',
    ],
    capacity: 6,
  },
])

const SLOTS_BY_ID = new Map(CHARACTER_SLOTS.map((slot) => [slot.id, slot]))

/**
 * Look up a slot definition by identifier.
 *
 * @param {string} slotId
 * @returns {{id: string, attachPoints: readonly string[], capacity: number}}
 */
export function getCharacterSlot(slotId: string): { id: string; attachPoints: readonly string[]; capacity: number } {
  const slot = SLOTS_BY_ID.get(slotId)
  if (!slot) {
    throw new RangeError(`Unknown character slot: "${slotId}"`)
  }
  return slot
}

/**
 * Normalise one loadout value into the list of equipment ids it holds.
 *
 * @param {string | readonly string[] | undefined} value
 * @returns {string[]}
 */
function toEquipmentIds(value: string | readonly string[] | undefined): string[] {
  if (value === undefined || value === null) return []
  return Array.isArray(value) ? [...value] : [value]
}

/**
 * Validate an equipment loadout against the slot table and the equipment
 * definitions.
 *
 * A loadout maps a slot id to an equipment id, or to an array of equipment
 * ids for a multi-item slot (`patches`):
 *
 * ```js
 * { face: 'balaclava', head: 'military-helmet' }
 * ```
 *
 * Every violation is reported as an English sentence; an empty list means the
 * loadout is valid.
 *
 * @param {Record<string, string | readonly string[]>} loadout
 * @param {readonly {id: string, slot: string, attachPoint: string, conflictsWith?: readonly string[]}[]} equipmentList
 * @returns {string[]}
 */
export function validateCharacterLoadout(loadout: Record<string, string | readonly string[]>, equipmentList: readonly { id: string; slot: string; attachPoint: string; conflictsWith?: readonly string[] }[]): string[] {
  if (!loadout || typeof loadout !== 'object' || Array.isArray(loadout)) {
    return ['loadout must be an object keyed by slot id']
  }
  const equipmentById = new Map(equipmentList.map((item) => [item.id, item]))
  const errors = []
  const equippedIds = new Set()

  for (const [slotId, value] of Object.entries(loadout)) {
    const slot = SLOTS_BY_ID.get(slotId)
    if (!slot) {
      errors.push(`unknown slot "${slotId}"`)
      continue
    }
    const ids = toEquipmentIds(value)
    if (ids.length > slot.capacity) {
      errors.push(
        `slot "${slotId}" accepts at most ${slot.capacity} item(s), got ${ids.length}`,
      )
    }
    for (const id of ids) {
      const equipment = equipmentById.get(id)
      if (!equipment) {
        errors.push(`slot "${slotId}": unknown equipment "${id}"`)
        continue
      }
      if (equipment.slot !== slotId) {
        errors.push(
          `equipment "${id}" belongs to slot "${equipment.slot}", not "${slotId}"`,
        )
      }
      if (!slot.attachPoints.includes(equipment.attachPoint)) {
        errors.push(
          `equipment "${id}" attaches to "${equipment.attachPoint}", not allowed in slot "${slotId}"`,
        )
      }
      if (equippedIds.has(id)) {
        errors.push(`equipment "${id}" is equipped more than once`)
      }
      equippedIds.add(id)
    }
  }

  const reportedConflicts = new Set()
  for (const id of equippedIds) {
    const equipment = equipmentById.get(id)
    for (const conflict of equipment.conflictsWith ?? []) {
      if (!equippedIds.has(conflict)) continue
      const key = [id, conflict].sort().join('|')
      if (reportedConflicts.has(key)) continue
      reportedConflicts.add(key)
      errors.push(
        `equipment "${id}" conflicts with equipped equipment "${conflict}"`,
      )
    }
  }

  return errors
}

/**
 * Whether an equipment id is equipped in a loadout.
 *
 * @param {Record<string, string | readonly string[]>} loadout
 * @param {string} equipmentId
 * @returns {boolean}
 */
export function isEquipmentEquipped(loadout: Record<string, string | readonly string[]>, equipmentId: string): boolean {
  if (!loadout || typeof loadout !== 'object') return false
  return Object.values(loadout).some((value) =>
    toEquipmentIds(value).includes(equipmentId),
  )
}

/**
 * Slot ids occupied by a loadout, in slot table order.
 *
 * @param {Record<string, string | readonly string[]>} loadout
 * @returns {string[]}
 */
export function getFilledSlots(loadout: Record<string, string | readonly string[]>): string[] {
  if (!loadout || typeof loadout !== 'object') return []
  return CHARACTER_SLOTS.filter((slot) => {
    const ids = toEquipmentIds(loadout[slot.id])
    return ids.length > 0
  }).map((slot) => slot.id)
}
