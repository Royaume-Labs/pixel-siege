import { STYLES } from "@/game/weapons/attachments"
import { armAssetId, KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { CHEST_STYLES, chestModel, ITEM_MODELS } from "@/game/data/loot-models"
import { WARDROBE_COLLECTIONS } from "@/game/data/wardrobe"
import { ZOMBIES } from "@/game/data/zombies/index"

/** Asset of the pieces of one collection of the wardrobe. */
export const wardrobeAssetId = (file: string) => `WARDROBE_${file}`

/** Asset of a part of the base of a weapon, by the name of its model and its id. */
export const partAssetId = (model: string, id: string) => `PART_${model}_${id}`.replaceAll("-", "_").toUpperCase()
/** Asset of an attachment made for a weapon, by the name of its model and its id. */
export const attachmentAssetId = (model: string, id: string) => `ATTACHMENT_${model}_${id}`.replaceAll("-", "_").toUpperCase()

/** Asset of a model filed under a folder of the models, by its file without its extension: `enemies/zombie-standard`, `loot/chest-noble`, `royaume/castle`. */
export const filedAssetId = (file: string) => file.replaceAll(/[/-]/g, "_").toUpperCase()

/** Kinds of external assets the rendering layer can load. */
export const ASSET_TYPES = Object.freeze({ MODEL: "model", TEXTURE: "texture" })

/** Public directory the external assets are served from. */
export const DEFAULT_ASSET_BASE_PATH = "/assets/"

/** Models with a role of their own, by identifier: each the file it is under the models. */
const MODELS = {
  PLAYER_SOLDIER: "character/player-soldier.glb",
  ARMS_FPS: "arms/fps-arms.glb",
  ARMS_SOLDIER_CLIPS: "arms/soldier-clips.glb",
  GRENADE: "items/grenade.gltf",
  EXPLOSION: "effects/grenade_explosion.gltf",
  STATION_SUPPLY: "stations/supply.gltf",
  STATION_WORKBENCH: "stations/workbench.gltf",
  STATION_ARMORY: "stations/armory.gltf",
  STATION_BEACON: "stations/beacon.gltf",
  DROP_HELICOPTER_INTERIOR: "cinematic/helicopter-interior.glb",
  DROP_HELICOPTER_EXTERIOR: "cinematic/helicopter-exterior.glb",
  DROP_CARGO_INTERIOR: "cinematic/cargo-interior.glb",
  DROP_CARGO_EXTERIOR: "cinematic/cargo-exterior.glb",
  DROP_PARACHUTE: "cinematic/parachute.glb",
  DROP_PARACHUTE_PACK: "cinematic/parachute-pack.glb",
  DROP_NIGHT_VISION_GOGGLES: "cinematic/night-vision-goggles.glb",
  DROP_FLARE: "cinematic/flare.glb",
} as const

/**
 * Stable names of those models: nothing but this file knows a path.
 */
export const ASSET_IDS = Object.freeze(Object.fromEntries(Object.keys(MODELS).map((id) => [id, id]))) as { readonly [Id in keyof typeof MODELS]: Id }

/** The parts and the attachments of the weapons redone with theirs, beside the model of each. */
const STYLED = Object.entries(STYLES).flatMap(([model, { parts, attachments }]) => [
  ...Object.keys(parts).map((id) => [partAssetId(model, id), `arms/${model}/parts/${id}.glb`]),
  ...Object.keys(attachments).map((id) => [attachmentAssetId(model, id), `arms/${model}/attachments/${id}.glb`]),
])

/** The models filed by folder under the models, each by the name of its file: every zombie, and the loot of the map. */
const FILED = [
  ...Object.keys(ZOMBIES).map((kind) => `enemies/${kind}`),
  ...CHEST_STYLES.map((style) => `loot/${chestModel(style)}`),
  ...Object.values(ITEM_MODELS).map((name) => `loot/${name}`),
]

/** Path of every known model, relative to the asset base path. */
export const ASSET_PATHS: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(
    [
      ...Object.entries(MODELS),
      ...Object.entries(KINGDOM_ARMS).flatMap(([id, { model }]) => {
        const asset = armAssetId(id)
        return asset ? [[asset, `arms/${model}.glb`]] : []
      }),
      ...WARDROBE_COLLECTIONS.map(({ id }) => [wardrobeAssetId(id), `wardrobe/${id}.glb`]),
      ...STYLED,
      ...FILED.map((file) => [filedAssetId(file), `${file}.glb`]),
    ].map(([id, file]) => [id, `models/${file}`]),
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

/** Names the asset of a model filed under a folder of the models on `manager`, registering it first where the game did not know it: a part of a map, by the name its drawing asks for. */
export const filedModel = (manager: AssetRegistry, file: string): string => {
  const id = filedAssetId(file)

  return manager.has(id) ? id : manager.register(id, `models/${file}.glb`, { type: ASSET_TYPES.MODEL })
}
