import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import {
  CHARACTER_SLOT_IDS,
  getCharacterSlot,
  validateCharacterLoadout,
} from './character-slots.ts'
import {
  EQUIPMENT_CATALOGUE,
  FEMALE_FITS,
} from './character-equipment-catalogue.ts'

/**
 * @typedef {object} CharacterEquipmentVariant
 * @property {string} id Variant name, kebab-case (`winter-camo`, ...).
 * @property {Record<string, string>} textures Material name to bitmap file
 *   name inside `public/assets/textures/character/<slug>/`. Variants swap
 *   textures on the same model, they never duplicate geometry.
 */

/**
 * @typedef {object} CharacterEquipmentDefinition
 * @property {string} id Stable identifier, equal to the asset slug.
 * @property {string} assetId Asset identifier of `ASSET_IDS` (render layer)
 *   the model is registered under.
 * @property {string} slot Slot of `CHARACTER_SLOTS` the item occupies.
 * @property {string} attachPoint Mount bone of the `character-base` rig.
 * @property {string} model Model path relative to the asset base path.
 * @property {readonly string[]} materials Materials embedded in the model.
 * @property {readonly CharacterEquipmentVariant[]} variants Texture variants.
 * @property {readonly string[]} conflictsWith Equipment ids that cannot be
 *   equipped at the same time (checked symmetrically).
 */

/**
 * Character equipment catalogue, in the order of `docs/character-catalogue.md`.
 * Each entry is one independent model; variants only swap textures.
 *
 * @type {readonly CharacterEquipmentDefinition[]}
 */
const HAND_WRITTEN: readonly CharacterEquipmentDefinition[] = [
  {
    id: 'balaclava',
    assetId: 'CHARACTER_BALACLAVA',
    slot: CHARACTER_SLOT_IDS.FACE,
    attachPoint: 'attach_head',
    model: 'models/character/balaclava.glb',
    materials: ['fabric_black', 'fabric_rib'],
    variants: [],
    conflictsWith: [],
  },
  {
    id: 'face-mask',
    assetId: 'CHARACTER_FACE_MASK',
    slot: CHARACTER_SLOT_IDS.FACE,
    attachPoint: 'attach_head',
    model: 'models/character/face-mask.glb',
    materials: ['fabric_olive', 'polymer_dark', 'mesh_dark'],
    variants: [],
    conflictsWith: [],
  },
  {
    id: 'tactical-goggles',
    assetId: 'CHARACTER_TACTICAL_GOGGLES',
    slot: CHARACTER_SLOT_IDS.HEAD,
    attachPoint: 'attach_head_ears',
    model: 'models/character/tactical-goggles.glb',
    materials: ['frame_polymer', 'lens_glass', 'strap_fabric'],
    variants: [],
    conflictsWith: ['gas-mask'],
  },
  {
    id: 'tactical-headset',
    assetId: 'CHARACTER_TACTICAL_HEADSET',
    slot: CHARACTER_SLOT_IDS.HEAD,
    attachPoint: 'attach_head_ears',
    model: 'models/character/tactical-headset.glb',
    materials: ['cushion_fabric', 'polymer_dark', 'metal_steel', 'led_green'],
    variants: [],
    conflictsWith: ['tactical-goggles', 'gas-mask'],
  },
  {
    id: 'shemagh',
    assetId: 'CHARACTER_SHEMAGH',
    slot: CHARACTER_SLOT_IDS.NECK,
    attachPoint: 'attach_neck',
    model: 'models/character/shemagh.glb',
    materials: ['cloth_woven', 'cloth_fold', 'cloth_fringe'],
    variants: [],
    conflictsWith: [],
  },
  {
    id: 'night-vision-goggles',
    assetId: 'CHARACTER_NIGHT_VISION_GOGGLES',
    slot: CHARACTER_SLOT_IDS.HEAD,
    attachPoint: 'attach_head',
    model: 'models/character/night-vision-goggles.glb',
    materials: ['polymer_dark', 'rubber_black', 'metal_steel', 'nvg_glass'],
    variants: [],
    conflictsWith: ['tactical-goggles', 'tactical-headset', 'gas-mask'],
  },
  {
    id: 'gas-mask',
    assetId: 'CHARACTER_GAS_MASK',
    slot: CHARACTER_SLOT_IDS.FACE,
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
  },
  {
    id: 'military-helmet',
    assetId: 'CHARACTER_MILITARY_HELMET',
    slot: CHARACTER_SLOT_IDS.HEAD,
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
  },
  {
    id: 'tactical-helmet',
    assetId: 'CHARACTER_TACTICAL_HELMET',
    slot: CHARACTER_SLOT_IDS.HEAD,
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
  },
  {
    id: 'military-cap',
    assetId: 'CHARACTER_MILITARY_CAP',
    slot: CHARACTER_SLOT_IDS.HEAD,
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
  },
  {
    id: 'beanie',
    assetId: 'CHARACTER_BEANIE',
    slot: CHARACTER_SLOT_IDS.HEAD,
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
  },
]

const CLOTHING_VARIANTS = ['woodland', 'desert', 'urban', 'snow']

/** Camouflage variants swap the main cloth of these items. */
const VARIANT_MATERIAL = {
  't-shirt': 'olive',
  'combat-shirt': 'olive',
  'field-jacket': 'canvas_olive',
  'tactical-jacket': 'charcoal',
  hoodie: 'grey',
  'thermal-sweater': 'knit_grey',
  'rain-poncho': 'nylon_olive',
  'combat-pants': 'camo_woodland',
  'cargo-pants': 'canvas_khaki',
  'combat-shorts': 'khaki',
  'helmet-cover': 'camo_woodland',
}

function fromCatalogue({ id, slot, attachPoints, materials, conflictsWith }) {
  const material = VARIANT_MATERIAL[id]
  return {
    id,
    assetId: `CHARACTER_${id.toUpperCase().replaceAll('-', '_')}`,
    slot,
    attachPoint: attachPoints[0],
    model: `models/character/${id}.glb`,
    materials,
    variants: material
      ? CLOTHING_VARIANTS.map((variant) => ({
          id: variant,
          textures: {
            [material]:
              id === 'helmet-cover'
                ? `camo-${variant}.png`
                : `${material.replaceAll('_', '-')}-${variant}.png`,
          },
        }))
      : [],
    conflictsWith,
  }
}

/**
 * Character equipment catalogue. Each entry is one independent model; variants
 * only swap textures. `femaleModel` is the fit for the female body, when it
 * differs.
 *
 * @type {readonly CharacterEquipmentDefinition[]}
 */
export const CHARACTER_EQUIPMENT: readonly CharacterEquipmentDefinition[] = deepFreeze(
  [...HAND_WRITTEN, ...EQUIPMENT_CATALOGUE.map(fromCatalogue)].map((item) =>
    FEMALE_FITS.includes(item.id)
      ? { ...item, femaleModel: `models/character/female/${item.id}.glb` }
      : item,
  ),
)

const EQUIPMENT_BY_ID = new Map(
  CHARACTER_EQUIPMENT.map((equipment) => [equipment.id, equipment]),
)

/**
 * Look up an equipment definition by identifier.
 *
 * @param {string} equipmentId
 * @returns {CharacterEquipmentDefinition}
 */
export function getCharacterEquipment(equipmentId: string): CharacterEquipmentDefinition {
  const equipment = EQUIPMENT_BY_ID.get(equipmentId)
  if (!equipment) {
    throw new RangeError(`Unknown character equipment: "${equipmentId}"`)
  }
  return equipment
}

const PACKS = new Set([
  'assault-backpack',
  'hydration-pack',
  'radio-backpack',
  'patrol-pack',
])
const VESTS = new Set(['plate-carrier', 'ballistic-vest', 'chest-rig'])
const CHEST_PATCHES = new Set([
  'custom-logo-patch',
  'rank-chevron',
  'name-tape',
])
/** Offsets in metres of items that move onto a worn pack. */
const ON_PACK = { bedroll: [0, 0.56, 0.008], 'folding-shovel': [0, 0, 0.186] }

/**
 * Offset in metres of an item from its modelled place, given what else is worn.
 *
 * @param {string} equipmentId
 * @param {readonly string[]} equippedIds
 * @returns {number[]}
 */
export function getMountOffset(equipmentId: string, equippedIds: readonly string[]): number[] {
  if (ON_PACK[equipmentId] && equippedIds.some((id) => PACKS.has(id))) {
    return ON_PACK[equipmentId]
  }
  if (
    CHEST_PATCHES.has(equipmentId) &&
    equippedIds.some((id) => VESTS.has(id))
  ) {
    return [0, 0, -0.031]
  }
  return [0, 0, 0]
}

/**
 * Validate a list of equipment ids worn together.
 *
 * @param {readonly string[]} equipmentIds
 * @returns {string[]}
 */
export function validateEquipmentList(equipmentIds: readonly string[]): string[] {
  const loadout = {}
  for (const id of equipmentIds) {
    const { slot } = getCharacterEquipment(id)
    ;(loadout[slot] ??= []).push(id)
  }
  return validateEquipmentLoadout(loadout)
}

/**
 * Put an item on, or take it off when it is already worn. Items that cannot be
 * worn with it come off, then the oldest ones of a slot that is full.
 *
 * @param {readonly string[]} equipmentIds Items worn, in the order put on.
 * @param {string} equipmentId
 * @returns {string[]}
 */
export function toggleEquipment(equipmentIds: readonly string[], equipmentId: string): string[] {
  if (equipmentIds.includes(equipmentId)) {
    return equipmentIds.filter((id) => id !== equipmentId)
  }
  const item = getCharacterEquipment(equipmentId)
  const worn = equipmentIds.filter(
    (id) =>
      !item.conflictsWith.includes(id) &&
      !getCharacterEquipment(id).conflictsWith.includes(equipmentId),
  )
  const sameSlot = worn.filter(
    (id) => getCharacterEquipment(id).slot === item.slot,
  )
  const excess = sameSlot.length + 1 - getCharacterSlot(item.slot).capacity
  const dropped = sameSlot.slice(0, Math.max(0, excess))
  return [...worn.filter((id) => !dropped.includes(id)), equipmentId]
}

/**
 * Validate a character equipment loadout against this catalogue.
 *
 * @param {Record<string, string | readonly string[]>} loadout
 * @returns {string[]}
 */
export function validateEquipmentLoadout(loadout: Record<string, string | readonly string[]>): string[] {
  return validateCharacterLoadout(loadout, CHARACTER_EQUIPMENT)
}

/**
 * Resolve the equipment definitions equipped by a loadout, in slot table
 * order.
 *
 * @param {Record<string, string | readonly string[]>} loadout
 * @returns {CharacterEquipmentDefinition[]}
 */
export function getEquippedEquipment(loadout: Record<string, string | readonly string[]>): CharacterEquipmentDefinition[] {
  if (!loadout || typeof loadout !== 'object') return []
  const equipped = []
  for (const slotId of Object.keys(loadout)) {
    const value = loadout[slotId]
    const ids = Array.isArray(value) ? value : value ? [value] : []
    for (const id of ids) {
      const equipment = EQUIPMENT_BY_ID.get(id)
      if (equipment) equipped.push(equipment)
    }
  }
  return equipped
}
