#!/usr/bin/env node
/**
 * Render equipment worn on a character body, cropped to the height it covers,
 * into `previews/worn/<slug>-<variant>.png`.
 *
 * Usage:
 *   node tools/character/render-worn-previews.ts <body.bbmodel> <variant> [slug...]
 *
 * `<variant>` names the output and picks `sources/<variant>/<slug>.bbmodel`
 * when that fit exists, else the shared source. Several slugs joined with `+`
 * render one loadout.
 */

import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { BbCube, BbModel } from './glb-common.ts'

/** A source read here: its textures are always listed. */
type Source = BbModel & { textures: NonNullable<BbModel['textures']> }

const MODELS = 'public/assets/models/character'
const SOURCES = `${MODELS}/sources`

const [, , bodyPath, variant, ...requested] = process.argv
if (!bodyPath || !variant) {
  console.error(
    'Usage: node tools/character/render-worn-previews.ts <body.bbmodel> <variant> [slug...]',
  )
  process.exit(1)
}
const slugs = requested.length
  ? requested
  : readdirSync(SOURCES)
      .filter((f) => f.endsWith('.bbmodel') && !f.startsWith('character-base'))
      .map((f) => f.slice(0, -8))

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Source
const body = read(bodyPath)
const work = mkdtempSync(join(tmpdir(), 'worn-'))
mkdirSync(`${MODELS}/previews/worn`, { recursive: true })

for (const name of slugs) {
  const textures = [...body.textures]
  const equipment = name.split('+').flatMap((slug): BbCube[] => {
    const fit = `${SOURCES}/${variant}/${slug}.bbmodel`
    const model = read(existsSync(fit) ? fit : `${SOURCES}/${slug}.bbmodel`)
    const offset = textures.length
    textures.push(...model.textures)
    return model.elements.map((element) => ({
      ...element,
      faces: Object.fromEntries(
        Object.entries(element.faces).map(([side, face]) => [
          side,
          // An untextured face (`null`) ends up on texture `offset`, as before.
          { ...face!, texture: (face!.texture as number) + offset },
        ]),
      ),
    }))
  })
  const low = Math.min(...equipment.map((e) => e.from[1])) - 0.12
  const high = Math.max(...equipment.map((e) => e.to[1])) + 0.12
  const elements = [
    ...body.elements.filter((e) => e.from && e.to[1] > low && e.from[1] < high),
    ...equipment,
  ]
  const source = join(work, 'worn.bbmodel')
  writeFileSync(
    source,
    JSON.stringify({
      name: 'worn',
      textures,
      elements,
      groups: [{ uuid: 'root', name: 'hips', origin: [0, 0, 0] }],
      outliner: [{ uuid: 'root', children: elements.map((e) => e.uuid) }],
    }),
  )
  execFileSync(process.execPath, [
    'tools/character/export-equipment-glb.ts',
    source,
    join(work, 'worn.glb'),
  ])
  execFileSync(
    process.execPath,
    ['tools/character/render-character-previews.ts', 'worn'],
    { env: { ...process.env, PREVIEW_MODELS_DIR: work } },
  )
  copyFileSync(
    join(work, 'previews/worn.png'),
    `${MODELS}/previews/worn/${name}-${variant}.png`,
  )
}
rmSync(work, { recursive: true, force: true })
console.log(`rendered ${slugs.length} on ${variant}`)
