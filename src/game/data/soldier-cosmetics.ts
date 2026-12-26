/*
 * What can be changed on the soldier, part by part. A part is the set of
 * meshes of `player-soldier.glb` its pattern names; a new skin adds options to
 * parts, then an entry to `SOLDIER_SKINS`.
 */

/** The part as modelled on the base soldier. */
export const BASE_OPTION = 'base'
/** The part taken off. */
export const NO_OPTION = 'none'

/** Option chosen for each changed part, keyed by part id. */
export type SoldierLook = Readonly<Record<string, string>>

export interface SoldierPart {
  id: string
  /** Matches the names of its meshes. */
  meshes: RegExp
  /** Whether the soldier is still whole without it. */
  removable: boolean
}

export const SOLDIER_PARTS: readonly SoldierPart[] = [
  // The head is only modelled where helmet and mask leave it bare.
  { id: 'helmet', meshes: /^(helmet|strap)_/, removable: false },
  { id: 'goggles', meshes: /^goggle_/, removable: true },
  { id: 'mask', meshes: /^(mask|hood_back)/, removable: false },
  { id: 'face', meshes: /^(head_face|eye)/, removable: false },
  {
    id: 'top',
    meshes: /^(torso_core|neck|collar_back|sleeve_|forearm_skin)/,
    removable: false,
  },
  {
    id: 'vest',
    meshes: /^(vest_|mag_|pouch_|back_plate|back_pouch)/,
    removable: true,
  },
  { id: 'patches', meshes: /^badge_/, removable: true },
  { id: 'gloves', meshes: /^glove_/, removable: false },
  { id: 'belt', meshes: /^belt/, removable: true },
  { id: 'holster', meshes: /^(holster_|thigh_strap)/, removable: true },
  {
    id: 'legs',
    meshes: /^(pelvis|crotch|thigh_(right|left)|shin_|pant_cuff)/,
    removable: false,
  },
  { id: 'knees', meshes: /^knee_pad/, removable: true },
  { id: 'boots', meshes: /^boot_/, removable: false },
]

export interface SoldierSkin {
  id: string
  collection: string
  look: SoldierLook
}

/** Shelves of the ready-made skins, filled as their models arrive. */
export const SKIN_COLLECTIONS: readonly string[] = [
  'origin',
  'french-army',
  'us-army',
  'special',
]

export const SOLDIER_SKINS: readonly SoldierSkin[] = [
  { id: 'kingdom-soldier', collection: 'origin', look: {} },
]

export function soldierPartOf(meshName: string): SoldierPart | undefined {
  return SOLDIER_PARTS.find((part) => part.meshes.test(meshName))
}

export function isMeshShown(meshName: string, look: SoldierLook): boolean {
  const part = soldierPartOf(meshName)
  return !part?.removable || look[part.id] !== NO_OPTION
}

/** A look as one line, for the replicated player rows. */
export function encodeLook(look: SoldierLook): string {
  return Object.entries(look)
    .filter(([, option]) => option !== BASE_OPTION)
    .map(([part, option]) => `${part}:${option}`)
    .sort()
    .join(',')
}

/** Reads a line of another machine: unknown parts and options are dropped. */
export function decodeLook(text: string): SoldierLook {
  const look: Record<string, string> = {}
  for (const entry of text.split(',')) {
    const [id, option] = entry.split(':')
    const part = SOLDIER_PARTS.find((candidate) => candidate.id === id)
    if (part?.removable && option === NO_OPTION) look[part.id] = option
  }
  return look
}
