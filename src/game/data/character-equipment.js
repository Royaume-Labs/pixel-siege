import { deepFreeze } from '../../shared/utils/deep-freeze.js'
import {
  CHARACTER_SLOT_IDS,
  validateCharacterLoadout,
} from './character-slots.js'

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
export const CHARACTER_EQUIPMENT = deepFreeze([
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
])

const EQUIPMENT_BY_ID = new Map(
  CHARACTER_EQUIPMENT.map((equipment) => [equipment.id, equipment]),
)

/**
 * Look up an equipment definition by identifier.
 *
 * @param {string} equipmentId
 * @returns {CharacterEquipmentDefinition}
 */
export function getCharacterEquipment(equipmentId) {
  const equipment = EQUIPMENT_BY_ID.get(equipmentId)
  if (!equipment) {
    throw new RangeError(`Unknown character equipment: "${equipmentId}"`)
  }
  return equipment
}

/**
 * Validate a character equipment loadout against this catalogue.
 *
 * @param {Record<string, string | readonly string[]>} loadout
 * @returns {string[]}
 */
export function validateEquipmentLoadout(loadout) {
  return validateCharacterLoadout(loadout, CHARACTER_EQUIPMENT)
}

/**
 * Resolve the equipment definitions equipped by a loadout, in slot table
 * order.
 *
 * @param {Record<string, string | readonly string[]>} loadout
 * @returns {CharacterEquipmentDefinition[]}
 */
export function getEquippedEquipment(loadout) {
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
