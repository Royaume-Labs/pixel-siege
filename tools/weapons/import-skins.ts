/*
 * Turns the weapon skins of the owner into the ones of the game: the textures
 * the game loads and their catalogue.
 *
 *   node --import ./server/alias.mjs tools/weapons/import-skins.ts <unzipped skins folder>
 *
 * A skin of the `speciale` collection exists on every weapon: it is bought once
 * for all of them.
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { KINGDOM_ARMS } from '../../src/game/data/kingdom-arms.ts'

const TEXTURES = 'public/assets/textures/skins'
const CATALOGUE = 'src/game/data/skin-catalogue.json'
const RARITIES: Record<string, string> = { commune: 'common', rare: 'rare', epique: 'epic', legendaire: 'legendary' }

interface Source {
  id: string
  arme: string
  nom: string
  rarete: string
  collection: string
  texture: string
  emissive: string | null
  vignette: string
  anime: {
    texture: string
    emissive: string | null
    images: number
    ips: number
    repeatY: number
  } | null
}

const from = resolve(process.argv[2] ?? '')
const { skins } = JSON.parse(readFileSync(join(from, 'skins.json'), 'utf8')) as { skins: Source[] }

/** Copy one PNG of the pack, refusing anything else. */
function copy(source: string, to: string) {
  const path = resolve(from, source)

  if (!path.startsWith(from + sep)) throw new Error(`Outside the pack: ${source}`)
  if (readFileSync(path).toString('latin1', 1, 4) !== 'PNG') {
    throw new Error(`Not a PNG: ${source}`)
  }

  copyFileSync(path, to)
}

const models = new Set(Object.values(KINGDOM_ARMS).map(({ model }) => model))
const catalogue: Record<string, object[]> = {}

rmSync(TEXTURES, { recursive: true, force: true })

for (const skin of skins) {
  const rarity = RARITIES[skin.rarete]

  if (!models.has(skin.arme) || !rarity) throw new Error(`Unknown: ${skin.id}`)

  const id = skin.id.split('__')[1]!.replaceAll('_', '-')

  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Bad id: ${skin.id}`)

  const folder = join(TEXTURES, skin.arme)
  mkdirSync(folder, { recursive: true })
  const file = (suffix: string) => join(folder, `${id}${suffix}.png`)
  const { anime } = skin
  copy(anime?.texture ?? skin.texture, file(''))
  const glow = anime ? anime.emissive : skin.emissive
  if (glow) copy(glow, file('-glow'))
  copy(skin.vignette, file('-icon'))
  ;(catalogue[skin.arme] ??= []).push({
    id,
    name: skin.nom,
    rarity,
    ...(skin.collection === 'speciale' && { universal: true }),
    ...(glow && { glow: true }),
    // Frames stacked in the image, frames a second, height of the image.
    ...(anime && {
      anim: [anime.images, anime.ips, anime.repeatY],
    }),
  })
}

writeFileSync(CATALOGUE, JSON.stringify(catalogue) + '\n')
console.log(`${skins.length} skins imported`)
