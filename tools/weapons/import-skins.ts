/*
 * Turns the weapon skins of the owner into the ones of the game: the textures
 * the game loads and their catalogue.
 *
 *   node --import ./server/alias.ts tools/weapons/import-skins.ts <unzipped skins folder>
 *
 * A skin of the `speciale` collection exists on every weapon: it is bought once
 * for all of them.
 *
 * The pack writes its ids and its weapons in French; the game reads English,
 * through `delivery-ids.ts`. The French stays in the keys of the tables and in
 * the one read of the list; the display names are the player's, in French.
 *
 * A glow map is cleaned as it comes in. The game lays it over the weapon as its
 * emissive map, which it reads by colour alone: the pixels the painter erased
 * keep their colour under a null alpha in the file, and would light the weapon
 * where nothing is meant to shine.
 *
 * The default look has its card like a skin's. Its vignette is ours, rendered
 * under `art/skin-thumbnails/`: copied beside the skins of every weapon once
 * the pack's are in, under a name of its own, so that a « Standard » skin of
 * the pack keeps the vignette it came with.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { modelOf, skinId } from "@/game/data/delivery-ids"
import { decodePng, encodePng } from "../shared/png.ts"

const TEXTURES = "public/assets/textures/skins"
const CATALOGUE = "src/game/data/skin-catalogue.json"
const RENDERS = "art/skin-thumbnails/renders"
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const DEFAULT_ICON = "default-icon.png"
/** The keys of `skins.json`, as the pack writes them. */
const PACK = {
  weapon: "arme",
  name: "nom",
  rarity: "rarete",
  collection: "collection",
  texture: "texture",
  emissive: "emissive",
  vignette: "vignette",
  anime: "anime",
  frames: "images",
  perSecond: "ips",
  repeat: "repeatY",
} as const
/** A rarity of the pack, by the name it gives it. */
const RARITIES: Record<string, string> = { commune: "common", rare: "rare", epique: "epic", legendaire: "legendary" }
/** A name of the pack as the game shows it, where the pack writes it otherwise. */
const NAMES: Record<string, string> = { "Roi de Cœur": "Roi de cœur" }

export interface ImportPaths {
  textures?: string
  catalogue?: string
  renders?: string
}

/** A skin as the game has it. */
interface Source {
  id: string
  model: string
  name: string
  rarity: string
  collection: string
  texture: string
  emissive: string | null
  vignette: string
  anime: {
    texture: string
    emissive: string | null
    frames: number
    perSecond: number
    repeat: number
  } | null
}

/** The list of the pack, in English from its keys on. */
const readPack = (root: string): Source[] => {
  const { skins } = JSON.parse(readFileSync(join(root, "skins.json"), "utf8")) as { skins: Record<string, unknown>[] }
  const text = (entry: Record<string, unknown>, key: string): string | null => (typeof entry[key] === "string" ? (entry[key] as string) : null)
  const number = (entry: Record<string, unknown>, key: string): number => (typeof entry[key] === "number" ? (entry[key] as number) : 0)

  return skins.map((entry) => {
    const raw = text(entry, "id")?.split("__")[1] ?? ""
    const id = skinId(raw)
    const frames = entry[PACK.anime] as Record<string, unknown> | null | undefined

    if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Bad id: ${text(entry, "id")}`)

    return {
      id,
      model: modelOf(text(entry, PACK.weapon) ?? ""),
      name: NAMES[text(entry, PACK.name) ?? ""] ?? text(entry, PACK.name) ?? "",
      rarity: RARITIES[text(entry, PACK.rarity) ?? ""] ?? "",
      collection: text(entry, PACK.collection) ?? "",
      texture: text(entry, PACK.texture) ?? "",
      emissive: text(entry, PACK.emissive),
      vignette: text(entry, PACK.vignette) ?? "",
      anime: frames
        ? {
            texture: text(frames, PACK.texture) ?? "",
            emissive: text(frames, PACK.emissive),
            frames: number(frames, PACK.frames),
            perSecond: number(frames, PACK.perSecond),
            repeat: number(frames, PACK.repeat),
          }
        : null,
    }
  })
}

/** The bytes of one PNG of the pack, refusing anything else. */
const png = (source: string, from: string): Buffer => {
  const path = resolve(from, source)

  if (!path.startsWith(from + sep)) throw new Error(`Outside the pack: ${source}`)

  const bytes = readFileSync(path)

  if (!bytes.subarray(0, 8).equals(PNG)) throw new Error(`Not a PNG: ${source}`)

  return bytes
}

/**
 * A glow map as the game reads it: the file of the pack when every pixel is
 * opaque, else the same image where the light of a pixel is folded into its
 * colour, which leaves an erased pixel black. Nothing is cut by luminance:
 * deep reds and blues glow dimmer than an erased band of the pack.
 * @returns What to write, and whether it had to be cleaned.
 */
const glowMap = (
  bytes: Buffer,
): {
  written: Buffer
  cleaned: boolean
} => {
  const { width, height, data } = decodePng(bytes)
  let cleaned = false

  for (let at = 0; at < data.length; at += 4) {
    const alpha = data[at + 3]!

    if (alpha === 255) continue

    for (let channel = 0; channel < 3; channel += 1) data[at + channel] = Math.round((data[at + channel]! * alpha) / 255)

    data[at + 3] = 255
    cleaned = true
  }

  return {
    written: cleaned ? encodePng(width, height, data) : bytes,
    cleaned,
  }
}

/** The default vignettes of weapons, by model: a weapon without one is a broken card. */
const defaultIcons = (renders: string, weapons: Iterable<string>): Map<string, Buffer> => {
  const icons = new Map<string, Buffer>()

  for (const model of weapons) {
    const path = join(renders, `${model}-${DEFAULT_ICON}`)

    if (!existsSync(path)) throw new Error(`No default vignette for ${model}: ${path}`)

    icons.set(model, readFileSync(path))
  }

  return icons
}

/** Imports every skin of a delivery; how many glow maps had to be cleaned. */
export const importSkins = (root: string, { textures = TEXTURES, catalogue: written = CATALOGUE, renders = RENDERS }: ImportPaths = {}) => {
  const from = resolve(root)
  const skins = readPack(from)
  const models = new Set(Object.values(KINGDOM_ARMS).map(({ model }) => model))
  // Read before the folder is emptied: one missing refuses the whole import.
  const defaults = defaultIcons(renders, models)
  const catalogue: Record<string, object[]> = {}
  let cleaned = 0

  rmSync(textures, { recursive: true, force: true })

  for (const skin of skins) {
    if (!models.has(skin.model) || !skin.rarity) throw new Error(`Unknown: ${skin.id}`)

    const folder = join(textures, skin.model)
    mkdirSync(folder, { recursive: true })
    const file = (suffix: string) => join(folder, `${skin.id}${suffix}.png`)
    const { anime } = skin
    writeFileSync(file(""), png(anime?.texture ?? skin.texture, from))
    const glow = anime ? anime.emissive : skin.emissive

    if (glow) {
      const map = glowMap(png(glow, from))

      writeFileSync(file("-glow"), map.written)
      if (map.cleaned) cleaned += 1
    }

    writeFileSync(file("-icon"), png(skin.vignette, from))
    ;(catalogue[skin.model] ??= []).push({
      id: skin.id,
      name: skin.name,
      rarity: skin.rarity,
      ...(skin.collection === "speciale" && { universal: true }),
      ...(glow && { glow: true }),
      // Frames stacked in the image, frames a second, height of the image.
      ...(anime && {
        anim: [anime.frames, anime.perSecond, anime.repeat],
      }),
    })
  }

  for (const [model, icon] of defaults) {
    mkdirSync(join(textures, model), { recursive: true })
    writeFileSync(join(textures, model, DEFAULT_ICON), icon)
  }

  writeFileSync(written, JSON.stringify(catalogue) + "\n")
  return { skins: skins.length, cleaned }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error("Missing the skins folder")

  const { skins, cleaned } = importSkins(process.argv[2])
  console.log(`${skins} skins imported, ${cleaned} glow maps cleaned`)
}
