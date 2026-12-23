#!/usr/bin/env node
/**
 * Fit the equipment sources to a character body and report what still clips.
 *
 * Every cube face that looks away from the body and sits behind the body, or
 * behind an equipment layer worn under it, is pushed just past it. Only the
 * horizontal faces move, so heights and pivots stay.
 *
 * Usage:
 *   node tools/character/fit-equipment.ts <body.bbmodel> [--out <dir>] [--check]
 *
 * Without `--out` the sources are rewritten in place. With it, only the assets
 * that differ on this body are written there, as `<dir>/<slug>.bbmodel`.
 */

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { BbModel, BbCube, BbOutlinerEntry, Vec3 } from './glb-common.ts'

type Segment = 'torso' | 'head' | 'armL' | 'armR' | 'legL' | 'legR'

interface Layer {
  rank: number
  slot: string
}

/** A cube of a source in millimetres. */
interface Box {
  from: number[]
  to: number[]
  seg: Segment
}
type FitCube = Box & { element: BbCube }
type Under = [slug: string, cubes: Box[]]

/** An outliner entry, with its children when it is a group. */
type Entry = BbOutlinerEntry

const SRC = 'public/assets/models/character/sources'
/** A face deeper than this is not a fit problem: the cube is meant to be inside. */
const REACH = 60
const MARGIN = 1.2

const w = (s: string) => s.split(' ')
// rank = layer (higher is worn over lower), slot = mutually exclusive family
const LAYERS: Record<string, Layer> = {}
const set = (rank: number, slot: string, list: string) =>
  w(list).forEach((s) => (LAYERS[s] = { rank, slot }))
set(
  1,
  'torso',
  't-shirt combat-shirt field-jacket tactical-jacket hoodie thermal-sweater',
)
set(1.5, 'pants', 'combat-pants cargo-pants combat-shorts')
set(
  2,
  'feet',
  'combat-boots tactical-sneakers light-shoes winter-boots flip-flops',
)
set(
  2,
  'hands',
  'tactical-gloves hard-knuckle-gloves fingerless-gloves winter-gloves',
)
set(2.2, 'knees', 'knee-pads')
set(2.1, 'gaiters', 'gaiters')
set(2.3, 'shins', 'shin-guards')
set(2.4, 'thighs', 'thigh-pads')
set(2.5, 'belt', 'tactical-belt')
set(2.6, 'forearm', 'forearm-guards')
set(2.7, 'elbow', 'elbow-pads')
set(2.5, 'armband', 'armband')
set(2.55, 'watch', 'tactical-watch')
set(2.55, 'bracelet', 'paracord-bracelet')
set(2.8, 'id', 'id-holder')
set(2.9, 'band', 'reflective-band')
set(2, 'dogtags', 'dog-tags')
set(3, 'vest', 'plate-carrier ballistic-vest chest-rig')
set(3.5, 'shoulders', 'shoulder-pads')
set(3.4, 'sideplates', 'side-plates')
set(3.3, 'neckprot', 'neck-protector')
set(3.2, 'groin', 'groin-protector')
set(3.1, 'backplate', 'back-plate')
set(3.6, 'holster', 'holster')
set(3.6, 'knife', 'knife-sheath')
set(3.6, 'mags', 'magazine-pouches')
set(3.6, 'utility', 'utility-pouch')
set(3.65, 'grenade', 'decorative-grenade')
set(3.6, 'dump', 'dump-pouch')
set(3.7, 'carabiners', 'carabiners')
set(3.6, 'tourniquet', 'tourniquet-pouch')
set(3.75, 'canteen', 'canteen')
set(3.8, 'radio', 'radio-unit')
set(3.9, 'binoculars', 'binoculars')
set(4, 'back', 'assault-backpack hydration-pack radio-backpack patrol-pack')
set(4.1, 'bedroll', 'bedroll')
set(4.2, 'shovel', 'folding-shovel')
set(3.05, 'patch-arm-r', 'unit-patch')
set(3.05, 'patch-arm-l', 'flag-patch')
set(3.05, 'patch-chest-r', 'custom-logo-patch')
set(3.05, 'patch-chest-l', 'rank-chevron')
set(3.05, 'patch-name', 'name-tape')
set(5, 'poncho', 'rain-poncho')
set(1, 'balaclava', 'balaclava')
set(2, 'face', 'face-mask gas-mask')
set(2.5, 'neckwear', 'neck-gaiter shemagh')
set(
  3,
  'headgear',
  'military-helmet tactical-helmet military-cap beanie field-hat baby-bonnet-propeller beret bandana ushanka traffic-cone-hat',
)
set(3.5, 'cover', 'helmet-cover')
set(4, 'eyes', 'tactical-goggles')
set(4.1, 'ears', 'tactical-headset')
set(4.2, 'nvg', 'night-vision-goggles')

/** Rig segment a cube rides on; cubes of different segments meet at joints by design. */
function segment(bone: string): Segment {
  const side = /_left$/.test(bone) ? 'L' : 'R'
  if (/arm|shoulder|wrist|hand_|^f_|thumb/.test(bone)) return `arm${side}`
  if (/leg|knee|foot|toe/.test(bone)) return `leg${side}`
  if (/head|neck/.test(bone)) return 'head'
  // chest or hips mounts may carry sleeve-height cubes (never the case for limbs)
  return 'torso'
}
/** Centre of each segment in millimetres; only x and z are read. */
const CENTER: Record<Segment, [number, number | null, number]> = {
  torso: [0, null, 0],
  head: [0, 1665, 0],
  armL: [-230, null, 0],
  armR: [230, null, 0],
  legL: [-95, null, 0],
  legR: [95, null, 0],
}
const hit = (a: Box, b: Box) =>
  [0, 1, 2].every(
    (k) =>
      Math.min(a.to[k]!, b.to[k]!) - Math.max(a.from[k]!, b.from[k]!) > 1.5,
  )
/** Rough half width and depth of each segment, to tell a side from a front. */
const HALF: Record<Segment, [number, number]> = {
  torso: [170, 100],
  head: [90, 110],
  armL: [50, 60],
  armR: [50, 60],
  legL: [70, 80],
  legR: [70, 80],
}
/** Outward axis of a plate-like cube: the side of the limb its centre sits on. */
function outward(c: Box) {
  const offset = [0, 2].map(
    (axis) => (c.from[axis]! + c.to[axis]!) / 2 - CENTER[c.seg][axis]!,
  ) as [number, number]
  const side =
    Math.abs(offset[0]) / HALF[c.seg][0] >= Math.abs(offset[1]) / HALF[c.seg][1]
      ? 0
      : 1
  return { axis: side * 2, sign: offset[side]! >= 0 ? 1 : -1 }
}
const HATS =
  'military-cap beanie field-hat baby-bonnet-propeller beret bandana ushanka traffic-cone-hat'
/** Combinations the loadout must refuse: [assets, assets they cannot be worn with]. */
const CONFLICTS: [string, string][] = [
  [
    HATS,
    'balaclava gas-mask tactical-headset tactical-goggles night-vision-goggles',
  ],
  ['baby-bonnet-propeller', 'face-mask neck-gaiter shemagh'],
  ['helmet-cover', HATS],
  [
    'gas-mask',
    'neck-gaiter shemagh tactical-helmet military-helmet helmet-cover',
  ],
  ['neck-gaiter', 'balaclava face-mask'],
  ['back-plate', 'assault-backpack hydration-pack radio-backpack patrol-pack'],
  ['neck-protector', 'hoodie'],

  ['neck-protector', 'back-plate name-tape'],
  ['bedroll', 'canteen dump-pouch folding-shovel'],
  ['carabiners', 'decorative-grenade'],
  ['id-holder', 'forearm-guards'],
  ['helmet-cover', 'tactical-goggles tactical-headset night-vision-goggles'],
  ['face-mask', 'balaclava'],
]
const conflicts = (a: string, b: string) =>
  CONFLICTS.some(
    ([x, y]) =>
      (w(x).includes(a) && w(y).includes(b)) ||
      (w(x).includes(b) && w(y).includes(a)),
  )
/** Declared offsets (mm) of assets that move onto a worn pack. */
const ON_PACK: Record<string, number[]> = {
  bedroll: [0, 560, 8],
  'folding-shovel': [0, 0, 186],
}
const VESTS = w('plate-carrier ballistic-vest chest-rig')
const VEST_PATCHES = w('custom-logo-patch rank-chevron name-tape')
const PACKS = w('assault-backpack hydration-pack radio-backpack patrol-pack')
const moved = (slug: string, other: string, cubes: Box[]): Box[] => {
  const d =
    (PACKS.includes(other) && ON_PACK[slug]) ||
    (VESTS.includes(other) && VEST_PATCHES.includes(slug) && [0, 0, -31])
  return d
    ? cubes.map((c) => ({
        ...c,
        from: c.from.map((v, k) => v + d[k]!),
        to: c.to.map((v, k) => v + d[k]!),
      }))
    : cubes
}
/** Faces of an outer cube that must stay outside what it is worn over. */
function facing(c: Box): [axis: number, sign: number][] {
  const c0 = CENTER[c.seg]
  const wraps =
    [0, 2].every((k) => c.from[k]! < c0[k]! && c.to[k]! > c0[k]!) &&
    Math.min(c.to[0]! - c.from[0]!, c.to[2]! - c.from[2]!) > 25
  return wraps
    ? [
        [0, 1],
        [0, -1],
        [2, 1],
        [2, -1],
      ]
    : [[outward(c).axis, outward(c).sign]]
}
const protrusion = (o: Box, n: Box, axis: number, sign: number) =>
  sign > 0 ? n.to[axis]! - o.to[axis]! : o.from[axis]! - n.from[axis]!

const uid = (e: Entry) => (typeof e === 'string' ? e : e.uuid)

/** Cubes of a source in millimetres, each with the rig segment it rides on. */
function load(path: string) {
  const model = JSON.parse(readFileSync(path, 'utf8')) as BbModel
  // Old sources nest the whole group in the outliner instead of `groups`.
  interface Group {
    name?: string
    children?: Entry[]
  }
  const groups = new Map<string, Group>(
    (model.groups ?? []).map((g) => [g.uuid, g]),
  )
  const bone = new Map<string, string | null | undefined>()
  const inline = (e: Entry): Group | null =>
    typeof e !== 'string' && e.children ? e : null
  const children = (e: Entry) =>
    typeof e === 'string' ? undefined : e.children
  const visit = (list: Entry[], top: string | null | undefined) => {
    for (const e of list) {
      const group = groups.get(uid(e)) ?? inline(e)
      if (group) visit(children(e) ?? group.children ?? [], top ?? group.name)
      else bone.set(uid(e), top)
    }
  }
  // The body nests bones; its cubes belong to the closest one, not the root.
  const nested = (list: Entry[], name: string | null) => {
    for (const e of list) {
      const group = groups.get(uid(e)) ?? inline(e)
      if (group) nested(children(e) ?? group.children ?? [], group.name ?? name)
      else bone.set(uid(e), name)
    }
  }
  if (model.name?.startsWith('character-base')) nested(model.outliner, null)
  else visit(model.outliner, null)
  const cubes = model.elements
    .filter((e) => e.from)
    .map((e): FitCube => ({
      element: e,
      from: e.from.map((v) => v * 1000),
      to: e.to.map((v) => v * 1000),
      seg: segment(bone.get(e.uuid)!),
    }))
  return { model, cubes }
}

const [, , bodyPath, ...flags] = process.argv
if (!bodyPath) {
  console.error(
    'Usage: node tools/character/fit-equipment.ts <body.bbmodel> [--out <dir>] [--check]',
  )
  process.exit(1)
}
const check = flags.includes('--check')
const out = flags.includes('--out') ? flags[flags.indexOf('--out') + 1] : null

const body: Box[] = load(bodyPath).cubes
const slugs = readdirSync(SRC)
  .filter((f) => f.endsWith('.bbmodel'))
  .map((f) => f.replace('.bbmodel', ''))
  .filter((s) => !s.startsWith('character-base'))
  .sort((a, b) => LAYERS[a]!.rank - LAYERS[b]!.rank)
const fitted = new Map<string, FitCube[]>()
const report: Record<string, number> = {}
const changed: string[] = []
for (const slug of slugs) {
  const asset = load(`${SRC}/${slug}.bbmodel`)
  const me = LAYERS[slug]!
  const lower = slugs.filter(
    (s) =>
      fitted.has(s) &&
      LAYERS[s]!.rank < me.rank &&
      LAYERS[s]!.slot !== me.slot &&
      !conflicts(slug, s),
  )
  const unders = (): Under[] => [
    ['body', body],
    ...lower.map((s): Under => [s, moved(s, slug, fitted.get(s)!)]),
  ]
  const sinking = (cube: Box, under: Under) => {
    const at = moved(slug, under[0], [cube])[0]!
    return under[1].flatMap((n) =>
      at.seg !== n.seg || !hit(at, n)
        ? []
        : facing(at)
            .map(([axis, sign]) => ({
              axis,
              sign,
              depth: protrusion(at, n, axis, sign),
            }))
            .filter((f) => f.depth > -0.5 && f.depth <= REACH),
    )
  }
  let touched = false
  if (!check) {
    for (let pass = 0; pass < 4; pass++)
      for (const under of unders())
        for (const cube of asset.cubes)
          // One move per face: the deepest overlap wins, they never add up.
          for (const [axis, sign] of [
            [0, 1],
            [0, -1],
            [2, 1],
            [2, -1],
          ]) {
            const depths = sinking(cube, under)
              .filter((f) => f.axis === axis && f.sign === sign)
              .map((f) => f.depth)
            if (depths.length === 0) continue
            cube[sign > 0 ? 'to' : 'from'][axis]! +=
              sign * (Math.max(...depths) + MARGIN)
            touched = true
          }
  }
  fitted.set(slug, asset.cubes)
  for (const under of unders()) {
    const left = asset.cubes.reduce(
      (n, cube) => n + sinking(cube, under).length,
      0,
    )
    if (left) report[`${slug}>${under[0]}`] = left
  }
  if (!touched) continue
  changed.push(slug)
  for (const cube of asset.cubes) {
    cube.element.from = cube.from.map((v) => Math.round(v * 10) / 10000) as Vec3
    cube.element.to = cube.to.map((v) => Math.round(v * 10) / 10000) as Vec3
  }
  if (out) mkdirSync(out, { recursive: true })
  writeFileSync(`${out ?? SRC}/${slug}.bbmodel`, JSON.stringify(asset.model))
}
console.log(JSON.stringify({ assets: slugs.length, changed, clipping: report }))
