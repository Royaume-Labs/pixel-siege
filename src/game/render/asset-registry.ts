import { STYLES } from "@/game/weapons/attachments"
import { armAssetId, KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { WARDROBE_COLLECTIONS } from "@/game/data/wardrobe"

/** Asset of the pieces of one collection of the wardrobe. */
export const wardrobeAssetId = (file: string) => `WARDROBE_${file}`

/** Asset of a part of the base of a weapon, by the name of its model and its id. */
export const partAssetId = (model: string, id: string) => `PART_${model}_${id}`.replaceAll("-", "_").toUpperCase()
/** Asset of an attachment made for a weapon, by the name of its model and its id. */
export const attachmentAssetId = (model: string, id: string) => `ATTACHMENT_${model}_${id}`.replaceAll("-", "_").toUpperCase()

/** Kinds of external assets the rendering layer can load. */
export const ASSET_TYPES = Object.freeze({ MODEL: "model", TEXTURE: "texture" })

/** Public directory the external assets are served from. */
export const DEFAULT_ASSET_BASE_PATH = "/assets/"

/** Models with a role of their own, by identifier. */
const MODELS = {
  PLAYER_SOLDIER: "character/player-soldier",
  ARMS_FPS: "arms/fps-arms",
  ARMS_SOLDIER_CLIPS: "arms/soldier-clips",
  DROP_HELICOPTER_INTERIOR: "cinematic/helicopter-interior",
  DROP_HELICOPTER_EXTERIOR: "cinematic/helicopter-exterior",
  DROP_CARGO_INTERIOR: "cinematic/cargo-interior",
  DROP_CARGO_EXTERIOR: "cinematic/cargo-exterior",
  DROP_PARACHUTE: "cinematic/parachute",
  DROP_PARACHUTE_PACK: "cinematic/parachute-pack",
  DROP_NIGHT_VISION_GOGGLES: "cinematic/night-vision-goggles",
  DROP_FLARE: "cinematic/flare",
} as const

/**
 * Stable names of those models: nothing but this file knows a path.
 */
export const ASSET_IDS = Object.freeze(Object.fromEntries(Object.keys(MODELS).map((id) => [id, id]))) as { readonly [Id in keyof typeof MODELS]: Id }

/** The parts and the attachments of the weapons redone with theirs, beside the model of each. */
const STYLED = Object.entries(STYLES).flatMap(([model, { parts, attachments }]) => [
  ...Object.keys(parts).map((id) => [partAssetId(model, id), `arms/${model}/parts/${id}`]),
  ...Object.keys(attachments).map((id) => [attachmentAssetId(model, id), `arms/${model}/attachments/${id}`]),
])

/** Path of every known model, relative to the asset base path. */
export const ASSET_PATHS: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(
    [
      ...Object.entries(MODELS),
      ...Object.entries(KINGDOM_ARMS).map(([id, { model }]) => [armAssetId(id)!, `arms/${model}`]),
      ...WARDROBE_COLLECTIONS.map(({ id }) => [wardrobeAssetId(id), `wardrobe/${id}`]),
      ...STYLED,
    ].map(([id, path]) => [id, `models/${path}.glb`]),
  ),
)

/** The part of `AssetManager` the registration needs. */
export interface AssetRegistry {
  has(id: string): boolean
  register(id: string, path: string, options?: { type?: string }): string
}

/**
 * Register every known asset path on an asset manager.
 *
 * @returns The asset manager.
 */
export const registerKnownAssets = <Registry extends AssetRegistry>(assetManager: Registry) => {
  for (const [id, path] of Object.entries(ASSET_PATHS)) {
    if (!assetManager.has(id)) {
      assetManager.register(id, path, { type: ASSET_TYPES.MODEL })
    }
  }

  return assetManager
}
