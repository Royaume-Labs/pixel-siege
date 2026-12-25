import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import {
  CHARACTER_SLOT_IDS,
  type CharacterLoadout,
  type CharacterSlotId,
  getCharacterSlot,
  validateCharacterLoadout,
} from './character-slots.ts'
import {
  EQUIPMENT_CATALOGUE,
  FEMALE_FITS,
} from './character-equipment-catalogue.ts'

export interface CharacterEquipmentVariant {
  /** Variant name, kebab-case (`winter-camo`, ...). */
  id: string
  /**
   * Material name to bitmap file name inside
   * `public/assets/textures/character/<slug>/`. Variants swap textures on the
   * same model, they never duplicate geometry.
   */
  textures: Record<string, string>
}

export interface CharacterEquipmentDefinition {
  /** Stable identifier, equal to the asset slug. */
  id: string
  /** Asset identifier of `ASSET_IDS` (render layer) of the model. */
  assetId: string
  /** Slot of `CHARACTER_SLOTS` the item occupies. */
  slot: CharacterSlotId
  /** Mount bone of the `character-base` rig. */
  attachPoint: string
  /** Model path relative to the asset base path. */
  model: string
  /** Fit for the female body, when it differs. */
  femaleModel?: string
  /** Materials embedded in the model. */
  materials: readonly string[]
  /** Texture variants. */
  variants: readonly CharacterEquipmentVariant[]
  /** Equipment ids that cannot be worn at the same time (symmetric). */
  conflictsWith: readonly string[]
}

/** A produced model of `EQUIPMENT_CATALOGUE`. */
interface CatalogueEntry {
  id: string
  slot: string
  attachPoints: string[]
  materials: string[]
  conflictsWith: string[]
}

/**
 * Character equipment catalogue, in the order of `docs/character-catalogue.md`.
 * Each entry is one independent model; variants only swap textures.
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
const VARIANT_MATERIAL: Readonly<Record<string, string>> = {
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

function fromCatalogue({
  id,
  slot,
  attachPoints,
  materials,
  conflictsWith,
}: CatalogueEntry): CharacterEquipmentDefinition {
  const material = VARIANT_MATERIAL[id]
  return {
    id,
    assetId: `CHARACTER_${id.toUpperCase().replaceAll('-', '_')}`,
    // The generated catalogue only names slots of `CHARACTER_SLOTS`.
    slot: slot as CharacterSlotId,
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
 */
export const CHARACTER_EQUIPMENT: readonly CharacterEquipmentDefinition[] =
  deepFreeze(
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
 */
export function getCharacterEquipment(
  equipmentId: string,
): CharacterEquipmentDefinition {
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
const ON_PACK: Readonly<Record<string, [number, number, number]>> = {
  bedroll: [0, 0.56, 0.008],
  'folding-shovel': [0, 0, 0.186],
}

/**
 * Offset in metres of an item from its modelled place, given what else is worn.
 */
export function getMountOffset(
  equipmentId: string,
  equippedIds: readonly string[],
): [number, number, number] {
  if (ON_PACK[equipmentId] && equippedIds.some((id) => PACKS.has(id))) {
    return ON_PACK[equipmentId]
  }
  if (
    CHEST_PATCHES.has(equipmentId) &&
    equippedIds.some((id) => VESTS.has(id))
  ) {
    return [0, 0, -0.031]
  }
  // The radio is modelled on a vest; without one it would float off the chest.
  if (
    equipmentId === 'radio-unit' &&
    !equippedIds.some((id) => VESTS.has(id))
  ) {
    return [0, 0, 0.031]
  }
  return [0, 0, 0]
}

/**
 * Validate a list of equipment ids worn together.
 */
export function validateEquipmentList(
  equipmentIds: readonly string[],
): string[] {
  const loadout: Record<string, string[]> = {}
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
 * @param equipmentIds Items worn, in the order put on.
 */
export function toggleEquipment(
  equipmentIds: readonly string[],
  equipmentId: string,
): string[] {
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
 */
export function validateEquipmentLoadout(loadout: CharacterLoadout): string[] {
  return validateCharacterLoadout(loadout, CHARACTER_EQUIPMENT)
}

/**
 * Resolve the equipment definitions equipped by a loadout, in slot table
 * order.
 */
export function getEquippedEquipment(
  loadout: CharacterLoadout,
): CharacterEquipmentDefinition[] {
  if (!loadout || typeof loadout !== 'object') return []
  const equipped: CharacterEquipmentDefinition[] = []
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
