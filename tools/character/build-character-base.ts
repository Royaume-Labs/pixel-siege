#!/usr/bin/env node
/**
 * Build the `character-base` body in the running Blockbench editor.
 *
 * The body (cubes, UV islands and painted bitmaps) is described here and sent
 * to Blockbench through its local MCP bridge, with the clips of
 * `character-clips.ts`. The rig (bones, pivots) and the clips that library does
 * not own (hand poses, rolls, falls, additive layers) are never touched.
 *
 * Usage:
 *   node tools/character/build-character-base.ts <source.bbmodel> <textures-dir>
 *
 * Blockbench must be open with the MCP plugin and without any open project.
 *
 * Conventions: metres, right is +X, the body faces -Z. `side()` cubes are
 * declared for the right side and mirrored; both sides share one UV island.
 */

import { randomUUID } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_HAIR_DYE, HAIR_DYES } from '../../src/game/data/hair-dyes.ts'
import { buildCharacterClips } from './character-clips.ts'
import type { Clip } from './character-clips.ts'
import type {
  BbAnimation,
  BbAnimator,
  BbModel,
  BbOutlinerEntry,
  Vec3,
} from './glb-common.ts'
import { encodePng } from './png.ts'

/** `[min, max]` on one axis, in metres. */
type Range = number[]

export interface CubeOptions {
  r?: number[]
  tag?: string
}

/** A cube as a body description declares it. */
export interface CubeSpec {
  bone: string
  name: string
  from: number[]
  to: number[]
  material: string
  rotation: number[]
  tag: string
  mirrored: boolean
  /** The right-side cube a left-side one mirrors. */
  source?: CubeSpec
}

/** A cube with its geometry, computed by `finalise`. */
interface BodyCube extends CubeSpec {
  pivot: number[]
  half: number[]
  radius2: number
  rows: number[][]
  source?: BodyCube
}

/** A builder bound to a bone and a material: tag and rotation stay free. */
export type Part = (
  name: string,
  x: Range,
  y: Range,
  z: Range,
  tag?: string,
  r?: number[],
) => void

type PartArgs = [
  name: string,
  x: Range,
  y: Range,
  z: Range,
  material: string,
  options?: CubeOptions,
]

export type Materials = Record<string, { size: number; density: number }>

interface Texel {
  i: number
  j: number
  w: number
  h: number
  face: string
  normal: number[]
  female: boolean
}

/** A ramp name and tone to shade, or a final RGB colour. */
type Painted = [string, number] | number[]
type Painter = (point: number[], texel: Texel) => Painted

interface Island {
  entry: BodyCube
  face: string
  w: number
  h: number
  worldNormal: number[]
  toWorld: (s: number, t: number) => number[]
  /** Position in the bitmap, set by `packIslands`. */
  x: number
  y: number
}

interface FaceSpec {
  uv: number[]
  texture: string | null
}

interface Bitmap {
  size: number
  usedRows: number
  png: Buffer
  dyes?: [string, Buffer][]
}

export interface Bone {
  origin: number[]
  parent: string | null
  uuid: string
}

const BRIDGE_URL = 'http://127.0.0.1:8787/command'
const UV_SPACE = 256
const DEG = Math.PI / 180

/** Bitmap size (px) and texel density (px per metre) of each material. */
const MATERIALS: Materials = {
  outfit: { size: 256, density: 80 },
  skin: { size: 128, density: 128 },
  hair: { size: 64, density: 128 },
  boots: { size: 64, density: 96 },
  rubber_sole: { size: 32, density: 64 },
}

// --- Body description -------------------------------------------------------

export const cubes: CubeSpec[] = []

/** Centred cube: bone, name, x/y/z ranges, material, options. */
export function cube(
  bone: string,
  name: string,
  x: Range,
  y: Range,
  z: Range,
  material: string,
  options: CubeOptions = {},
) {
  cubes.push({
    bone,
    name,
    from: [x[0]!, y[0]!, z[0]!],
    to: [x[1]!, y[1]!, z[1]!],
    material,
    rotation: options.r ?? [0, 0, 0],
    tag: options.tag ?? material,
    mirrored: false,
  })
}

/** Right-side cube, mirrored to the left. */
export function side(
  bone: string,
  name: string,
  x: Range,
  y: Range,
  z: Range,
  material: string,
  options: CubeOptions = {},
) {
  cube(bone, name, x, y, z, material, options)
  const right = cubes.at(-1)!
  right.bone = PAIRED_BONE.test(bone) ? `${bone}_right` : bone
  right.name = `${name}_right`
  right.mirrored = true
}

const PAIRED_BONE = /^(shoulder|arm_|hand|f_|fingers|thumb_|leg_|foot|toe)/

function buildHead() {
  const skin = (...args: PartArgs) => cube('head', ...args)
  const pair = (...args: PartArgs) => side('head', ...args)

  skin('skull', [-0.073, 0.073], [1.592, 1.768], [-0.088, 0.088], 'skin')
  skin('forehead', [-0.064, 0.064], [1.698, 1.75], [-0.097, -0.08], 'skin')
  pair('temple', [0.05, 0.076], [1.66, 1.74], [-0.082, 0.0], 'skin')
  pair('brow_ridge', [0.007, 0.066], [1.685, 1.703], [-0.104, -0.08], 'skin', {
    r: [0, -5, 3],
  })
  pair('eyebrow', [0.013, 0.06], [1.689, 1.698], [-0.109, -0.09], 'hair', {
    r: [0, -6, 5],
    tag: 'brow',
  })
  skin('glabella', [-0.01, 0.01], [1.672, 1.7], [-0.107, -0.08], 'skin')
  pair('eyeball', [0.0155, 0.0535], [1.662, 1.684], [-0.0925, -0.08], 'hair', {
    tag: 'eye',
  })
  pair('eyelid_upper', [0.015, 0.054], [1.681, 1.69], [-0.098, -0.082], 'skin')
  pair(
    'eyelid_lower',
    [0.016, 0.053],
    [1.655, 1.6635],
    [-0.096, -0.082],
    'skin',
  )
  skin(
    'nose_bridge',
    [-0.0085, 0.0085],
    [1.63, 1.69],
    [-0.1165, -0.088],
    'skin',
    {
      r: [14, 0, 0],
    },
  )
  skin('nose_tip', [-0.0135, 0.0135], [1.617, 1.637], [-0.131, -0.09], 'skin', {
    tag: 'nose',
  })
  pair('nostril', [0.008, 0.0205], [1.616, 1.63], [-0.117, -0.088], 'skin', {
    tag: 'nose',
  })
  pair('cheekbone', [0.026, 0.07], [1.63, 1.6565], [-0.0965, -0.07], 'skin', {
    r: [0, -7, 5],
  })
  pair('cheek', [0.03, 0.066], [1.575, 1.634], [-0.092, -0.03], 'skin', {
    r: [0, -4, 3],
  })
  skin('muzzle', [-0.036, 0.036], [1.566, 1.622], [-0.104, -0.06], 'skin')
  skin(
    'lip_upper',
    [-0.024, 0.024],
    [1.5875, 1.5945],
    [-0.1095, -0.09],
    'skin',
    {
      tag: 'lip',
    },
  )
  skin(
    'mouth_line',
    [-0.026, 0.026],
    [1.5838, 1.588],
    [-0.1055, -0.09],
    'skin',
    {
      tag: 'mouth',
    },
  )
  skin('lip_lower', [-0.02, 0.02], [1.5755, 1.584], [-0.1085, -0.09], 'skin', {
    tag: 'lip',
  })
  skin('jaw', [-0.054, 0.054], [1.541, 1.6], [-0.094, 0.028], 'skin')
  pair('jaw_angle', [0.044, 0.0705], [1.561, 1.64], [-0.058, 0.03], 'skin', {
    r: [0, 0, -6],
  })
  skin('chin', [-0.03, 0.03], [1.532, 1.565], [-0.112, -0.07], 'skin')
  skin('chin_boss', [-0.018, 0.018], [1.54, 1.56], [-0.1165, -0.09], 'skin')

  pair('ear', [0.071, 0.0885], [1.637, 1.692], [-0.004, 0.026], 'skin', {
    r: [0, 14, 0],
    tag: 'ear',
  })
  pair('ear_helix', [0.082, 0.0925], [1.655, 1.6945], [0.012, 0.03], 'skin', {
    r: [0, 14, 0],
    tag: 'ear',
  })

  // Short military cut: faded sides, longer textured top.
  pair('hair_side', [0.055, 0.0765], [1.7, 1.757], [-0.066, 0.086], 'hair', {
    tag: 'fade',
  })
  pair(
    'hair_sideburn',
    [0.06, 0.0775],
    [1.652, 1.705],
    [-0.034, -0.008],
    'hair',
    {
      tag: 'fade',
    },
  )
  pair(
    'hair_behind_ear',
    [0.06, 0.0755],
    [1.652, 1.705],
    [0.034, 0.086],
    'hair',
    {
      tag: 'fade',
    },
  )
  skin('hair_back', [-0.07, 0.07], [1.63, 1.757], [0.07, 0.0945], 'hair', {
    tag: 'fade',
  })
  skin('hair_nape', [-0.052, 0.052], [1.594, 1.636], [0.07, 0.091], 'hair', {
    tag: 'fade',
  })
  skin(
    'hair_top',
    [-0.0745, 0.0745],
    [1.752, 1.7725],
    [-0.0925, 0.0905],
    'hair',
  )
  skin('hair_crown', [-0.056, 0.056], [1.768, 1.7785], [-0.085, 0.07], 'hair')
  skin(
    'hair_fringe_a',
    [-0.066, -0.026],
    [1.738, 1.77],
    [-0.1015, -0.075],
    'hair',
    {
      r: [0, 0, 7],
    },
  )
  skin(
    'hair_fringe_b',
    [-0.03, 0.022],
    [1.7435, 1.7765],
    [-0.1045, -0.07],
    'hair',
    {
      r: [0, 0, -4],
    },
  )
  skin(
    'hair_fringe_c',
    [0.018, 0.067],
    [1.7405, 1.7715],
    [-0.1005, -0.07],
    'hair',
    {
      r: [0, 0, -9],
    },
  )
  skin('hair_tuft_a', [-0.044, -0.008], [1.77, 1.78], [-0.078, -0.01], 'hair')
  skin('hair_tuft_b', [0.006, 0.046], [1.769, 1.7796], [-0.066, 0.022], 'hair')
}

function buildNeck() {
  cube('neck', 'neck', [-0.05, 0.05], [1.44, 1.612], [-0.0515, 0.0625], 'skin')
  side(
    'neck',
    'neck_tendon',
    [0.016, 0.034],
    [1.455, 1.57],
    [-0.058, -0.03],
    'skin',
    {
      r: [0, 0, -13],
    },
  )
  side(
    'neck',
    'neck_side',
    [0.034, 0.0575],
    [1.44, 1.585],
    [-0.026, 0.0465],
    'skin',
  )
  cube(
    'neck',
    'adams_apple',
    [-0.009, 0.009],
    [1.502, 1.524],
    [-0.061, -0.04],
    'skin',
  )
}

function buildTorso() {
  const mid: Part = (name, x, y, z, tag, r) =>
    cube('chest', name, x, y, z, 'outfit', { tag: tag ?? 'shirt', r })
  const pair: Part = (name, x, y, z, tag, r) =>
    side('chest', name, x, y, z, 'outfit', { tag: tag ?? 'shirt', r })

  mid('chest_upper', [-0.17, 0.17], [1.29, 1.437], [-0.092, 0.089])
  mid('ribcage', [-0.155, 0.155], [1.165, 1.3], [-0.094, 0.085])
  pair(
    'pectoral',
    [0.006, 0.15],
    [1.302, 1.412],
    [-0.111, -0.08],
    'shirt',
    [0, -5, 0],
  )
  pair(
    'shoulder_yoke',
    [0.04, 0.2],
    [1.418, 1.4625],
    [-0.0665, 0.0655],
    'yoke',
    [0, 0, -11],
  )
  pair('side_panel', [0.13, 0.162], [1.18, 1.33], [-0.05, 0.046], 'panel')
  mid('upper_back', [-0.128, 0.128], [1.325, 1.443], [0.07, 0.1055], 'yoke')
  pair(
    'shoulder_blade',
    [0.022, 0.138],
    [1.25, 1.372],
    [0.07, 0.101],
    'shirt',
    [0, 5, 0],
  )
  pair('lat', [0.03, 0.146], [1.17, 1.27], [0.06, 0.0935])
  mid('trapezius', [-0.088, 0.088], [1.43, 1.4755], [-0.05, 0.075], 'yoke')

  // Ribbed collar around the neck, quarter-zip placket on the chest.
  mid(
    'collar_front',
    [-0.05, 0.05],
    [1.452, 1.4835],
    [-0.072, -0.054],
    'rib',
    [8, 0, 0],
  )
  mid('collar_back', [-0.055, 0.055], [1.462, 1.502], [0.055, 0.073], 'rib')
  pair('collar_side', [0.05, 0.068], [1.457, 1.494], [-0.063, 0.066], 'rib')
  mid(
    'collar_base',
    [-0.061, 0.061],
    [1.425, 1.4595],
    [-0.0695, -0.045],
    'yoke',
  )
  mid('placket', [-0.013, 0.013], [1.318, 1.458], [-0.1155, -0.085], 'placket')
  mid('zip_pull', [-0.0045, 0.0045], [1.405, 1.424], [-0.1205, -0.11], 'metal')

  const waist: Part = (name, x, y, z, tag, r) =>
    cube('spine', name, x, y, z, 'outfit', { tag: tag ?? 'shirt', r })
  waist('abdomen', [-0.134, 0.134], [1.04, 1.18], [-0.086, 0.074])
  waist('belly_fold_low', [-0.141, 0.141], [1.05, 1.0835], [-0.0935, 0.081])
  waist(
    'belly_fold_mid',
    [-0.1385, 0.1385],
    [1.098, 1.123],
    [-0.0895, 0.0775],
    'shirt',
    [0, 0, 1.6],
  )
  waist(
    'belly_fold_high',
    [-0.1445, 0.1445],
    [1.14, 1.171],
    [-0.091, 0.08],
    'shirt',
    [0, 0, -1.4],
  )

  const hip: Part = (name, x, y, z, tag, r) =>
    cube('hips', name, x, y, z, 'outfit', { tag: tag ?? 'trouser', r })
  const hips: Part = (name, x, y, z, tag, r) =>
    side('hips', name, x, y, z, 'outfit', { tag: tag ?? 'trouser', r })
  hip('pelvis', [-0.15, 0.15], [0.895, 1.035], [-0.0925, 0.0885])
  hip('crotch', [-0.052, 0.052], [0.845, 0.93], [-0.0785, 0.08])
  hip(
    'waistband',
    [-0.147, 0.147],
    [1.012, 1.055],
    [-0.0965, 0.0905],
    'trouser_dark',
  )
  hip('belt', [-0.152, 0.152], [1.02, 1.046], [-0.1015, 0.0955], 'belt')
  hip(
    'belt_buckle',
    [-0.0215, 0.0215],
    [1.0165, 1.0495],
    [-0.109, -0.09],
    'buckle',
  )
  hips(
    'belt_loop',
    [0.071, 0.083],
    [1.01, 1.0545],
    [-0.1055, -0.09],
    'trouser_dark',
  )
  hips(
    'belt_loop_back',
    [0.05, 0.062],
    [1.01, 1.0545],
    [0.085, 0.0995],
    'trouser_dark',
  )
  hip('fly', [-0.012, 0.012], [0.915, 1.014], [-0.0985, -0.08], 'trouser_dark')
  hips(
    'hip_pocket',
    [0.112, 0.121],
    [0.925, 1.008],
    [-0.0965, -0.08],
    'trouser_dark',
    [0, 0, 24],
  )
  hips('glute', [0.006, 0.134], [0.862, 0.98], [0.06, 0.119])
  hips(
    'back_pocket',
    [0.036, 0.11],
    [0.897, 0.962],
    [0.1, 0.1235],
    'pocket_trouser',
  )
  hips(
    'back_pocket_flap',
    [0.032, 0.114],
    [0.953, 0.974],
    [0.1, 0.1265],
    'trouser_dark',
  )
}

export function buildArms() {
  const upper: Part = (name, x, y, z, tag, r) =>
    side('arm_upper', name, x, y, z, 'outfit', { tag: tag ?? 'shirt', r })
  upper('deltoid', [0.17, 0.292], [1.35, 1.4225], [-0.066, 0.064])
  upper(
    'shoulder_top',
    [0.172, 0.286],
    [1.4055, 1.4385],
    [-0.0585, 0.0565],
    'yoke',
    [0, 0, -13],
  )
  upper(
    'deltoid_outer',
    [0.276, 0.3],
    [1.347, 1.411],
    [-0.049, 0.047],
    'shirt',
    [0, 0, -3],
  )
  upper('upper_arm', [0.177, 0.284], [1.245, 1.365], [-0.055, 0.054])
  upper('biceps', [0.186, 0.272], [1.24, 1.332], [-0.0605, -0.03])
  upper('triceps', [0.188, 0.276], [1.262, 1.36], [0.03, 0.0605])
  upper(
    'sleeve_patch',
    [0.28, 0.304],
    [1.351, 1.406],
    [-0.03, 0.028],
    'loop_field',
    [0, 0, -3],
  )
  upper(
    'sleeve_fold_upper',
    [0.174, 0.2885],
    [1.268, 1.29],
    [-0.0635, 0.0585],
    'shirt',
    [0, 0, 3],
  )
  upper('sleeve_fold_elbow', [0.18, 0.282], [1.205, 1.25], [-0.051, 0.05])

  const lower: Part = (name, x, y, z, tag, r) =>
    side('arm_lower', name, x, y, z, 'outfit', { tag: tag ?? 'shirt', r })
  lower('elbow', [0.183, 0.2775], [1.155, 1.236], [-0.0485, 0.0475])
  lower('elbow_patch', [0.194, 0.267], [1.142, 1.228], [0.035, 0.057], 'panel')
  lower('forearm_upper', [0.18, 0.281], [1.075, 1.172], [-0.053, 0.0505])
  lower(
    'forearm_muscle',
    [0.262, 0.2865],
    [1.085, 1.16],
    [-0.036, 0.034],
    'shirt',
    [0, 0, -4],
  )
  lower('forearm_mid', [0.188, 0.273], [1.005, 1.09], [-0.0455, 0.044])
  lower(
    'forearm_fold',
    [0.1845, 0.2765],
    [1.034, 1.056],
    [-0.0495, 0.048],
    'shirt',
    [0, 0, -3],
  )
  lower('forearm_lower', [0.194, 0.2665], [0.962, 1.02], [-0.0415, 0.0395])
  lower('cuff', [0.19, 0.27], [0.951, 0.9815], [-0.0455, 0.0435], 'rib')
}

/** Finger chains: bone prefix, z centre, half width, joint heights, shortest tip. */
const FINGERS: [string, number, number, [number, number, number, number]][] = [
  ['index', -0.0405, 0.0092, [0.848, 0.8, 0.77, 0.742]],
  ['middle', -0.0205, 0.0094, [0.846, 0.794, 0.762, 0.731]],
  ['ring', -0.0005, 0.0092, [0.848, 0.801, 0.771, 0.742]],
  ['pinky', 0.0195, 0.0083, [0.853, 0.818, 0.796, 0.774]],
]

export function buildHands() {
  const hand: Part = (name, x, y, z, tag, r) =>
    side('hand', name, x, y, z, 'skin', { tag: tag ?? 'hand', r })
  hand('wrist', [0.207, 0.2525], [0.9, 0.972], [-0.0315, 0.0305])
  hand('palm', [0.213, 0.2465], [0.838, 0.915], [-0.0485, 0.0285])
  hand('back_of_hand', [0.24, 0.2512], [0.85, 0.908], [-0.0445, 0.0235])
  hand('thumb_mound', [0.206, 0.234], [0.862, 0.912], [-0.0555, -0.018])
  hand('heel_of_hand', [0.2075, 0.23], [0.856, 0.908], [0.0, 0.0255])

  for (const [finger, z, half, y] of FINGERS) {
    for (let joint = 1; joint <= 3; joint++) {
      const slim = (joint - 1) * 0.0006
      const top = y[joint - 1]! + (joint > 1 ? 0.003 : 0)
      side(
        `f_${finger}_${joint}`,
        `finger_${finger}_${joint}`,
        [0.2145 + slim * 2, 0.2448 - slim * 3],
        [y[joint]!, top],
        [z - half + slim, z + half - slim],
        'skin',
        { tag: 'finger' },
      )
    }
    side(
      `f_${finger}_1`,
      `knuckle_${finger}`,
      [0.24, 0.2535],
      [y[0] - 0.012, y[0] + 0.004],
      [z - half + 0.0015, z + half - 0.0015],
      'skin',
      { tag: 'knuckle' },
    )
    side(
      `f_${finger}_3`,
      `nail_${finger}`,
      [0.238, 0.2448],
      [y[3] + 0.002, y[3] + 0.0145],
      [z - half + 0.0032, z + half - 0.0032],
      'skin',
      { tag: 'nail' },
    )
  }

  side(
    'thumb_1',
    'thumb_base',
    [0.2125, 0.2425],
    [0.866, 0.908],
    [-0.0725, -0.042],
    'skin',
    { tag: 'hand' },
  )
  side(
    'thumb_2',
    'thumb_mid',
    [0.2145, 0.2405],
    [0.831, 0.871],
    [-0.0835, -0.0585],
    'skin',
    { tag: 'finger' },
  )
  side(
    'thumb_3',
    'thumb_tip',
    [0.2155, 0.2395],
    [0.8, 0.8345],
    [-0.0905, -0.068],
    'skin',
    { tag: 'finger' },
  )
  side(
    'thumb_3',
    'nail_thumb',
    [0.2195, 0.2355],
    [0.8025, 0.8195],
    [-0.0918, -0.08],
    'skin',
    { tag: 'nail' },
  )
}

export function buildLegs() {
  const upper: Part = (name, x, y, z, tag, r) =>
    side('leg_upper', name, x, y, z, 'outfit', { tag: tag ?? 'trouser', r })
  upper('thigh_top', [0.013, 0.163], [0.735, 0.925], [-0.0885, 0.0865])
  upper('quadriceps', [0.034, 0.142], [0.62, 0.87], [-0.0965, -0.05])
  upper('hamstring', [0.03, 0.146], [0.63, 0.86], [0.05, 0.0935])
  upper('thigh_mid', [0.021, 0.167], [0.612, 0.75], [-0.083, 0.081])
  upper('thigh_low', [0.028, 0.1605], [0.5, 0.63], [-0.077, 0.0745])
  upper(
    'thigh_fold',
    [0.0165, 0.1675],
    [0.664, 0.689],
    [-0.0895, 0.0875],
    'trouser',
    [0, 0, 3],
  )
  upper(
    'knee_fold',
    [0.025, 0.164],
    [0.541, 0.567],
    [-0.082, 0.0795],
    'trouser',
    [0, 0, -3],
  )
  upper(
    'cargo_pocket',
    [0.16, 0.186],
    [0.625, 0.745],
    [-0.052, 0.054],
    'pocket_trouser',
  )
  upper(
    'cargo_flap',
    [0.16, 0.19],
    [0.732, 0.771],
    [-0.056, 0.058],
    'trouser_dark',
  )

  const lower: Part = (name, x, y, z, tag, r) =>
    side('leg_lower', name, x, y, z, 'outfit', { tag: tag ?? 'trouser', r })
  lower('knee', [0.0335, 0.1555], [0.438, 0.542], [-0.079, 0.0665])
  lower('knee_patch', [0.046, 0.143], [0.43, 0.555], [-0.0905, -0.06], 'panel')
  lower('knee_dart', [0.051, 0.138], [0.473, 0.51], [-0.0975, -0.07], 'panel')
  lower('calf', [0.032, 0.157], [0.29, 0.455], [-0.0605, 0.077])
  lower('calf_muscle', [0.045, 0.145], [0.32, 0.44], [0.05, 0.082])
  lower('shin', [0.054, 0.134], [0.25, 0.435], [-0.0685, -0.04])
  lower('ankle_leg', [0.04, 0.15], [0.195, 0.305], [-0.0575, 0.0645])
  lower(
    'leg_fold',
    [0.0355, 0.1535],
    [0.263, 0.287],
    [-0.0655, 0.0705],
    'trouser',
    [0, 0, 4],
  )
  lower(
    'blouse_upper',
    [0.0375, 0.1525],
    [0.19, 0.224],
    [-0.0645, 0.068],
    'trouser',
    [0, 0, -3],
  )
  lower('blouse_lower', [0.034, 0.156], [0.152, 0.197], [-0.0705, 0.0725])
  lower(
    'blouse_hem',
    [0.043, 0.147],
    [0.138, 0.157],
    [-0.0605, 0.063],
    'trouser_dark',
  )
}

export function buildFeet() {
  const foot: Part = (name, x, y, z, tag, r) =>
    side('foot', name, x, y, z, 'boots', { tag: tag ?? 'leather', r })
  foot('boot_shaft', [0.049, 0.141], [0.07, 0.156], [-0.0525, 0.0575])
  foot(
    'boot_collar',
    [0.0455, 0.1445],
    [0.116, 0.1445],
    [-0.0435, 0.0615],
    'padding',
  )
  foot(
    'boot_tongue',
    [0.071, 0.119],
    [0.08, 0.15],
    [-0.0665, -0.04],
    'nylon',
    [-6, 0, 0],
  )
  foot('boot_heel_cup', [0.0445, 0.1455], [0.028, 0.0885], [0.02, 0.084])
  foot('boot_quarter', [0.046, 0.144], [0.028, 0.0815], [-0.075, 0.03])
  foot(
    'boot_instep',
    [0.055, 0.135],
    [0.06, 0.103],
    [-0.0835, -0.02],
    'nylon',
    [-24, 0, 0],
  )
  foot('boot_vamp', [0.0475, 0.1425], [0.028, 0.0715], [-0.1165, -0.06])
  foot('heel_counter', [0.056, 0.134], [0.03, 0.105], [0.07, 0.0885], 'nylon')
  for (let row = 0; row < 3; row++) {
    const y = 0.0815 + row * 0.0215
    const z = -0.0905 + row * 0.0125
    foot(
      `lace_${row + 1}`,
      [0.066, 0.124],
      [y, y + 0.0062],
      [z, z + 0.03],
      'lace',
    )
  }
  foot('lace_knot', [0.086, 0.104], [0.1375, 0.1485], [-0.0745, -0.055], 'lace')

  const sole = (bone: string, name: string, x: Range, y: Range, z: Range) =>
    side(bone, name, x, y, z, 'rubber_sole')
  sole('foot', 'sole', [0.0415, 0.1485], [0.008, 0.0305], [-0.118, 0.0875])
  sole('foot', 'heel_block', [0.044, 0.146], [0, 0.012], [0.024, 0.085])
  sole('foot', 'sole_tread', [0.046, 0.144], [0, 0.012], [-0.112, -0.022])
  sole('toe', 'toe_sole', [0.044, 0.146], [0, 0.0255], [-0.176, -0.113])
  side(
    'toe',
    'toe_box',
    [0.0487, 0.1413],
    [0.022, 0.0665],
    [-0.1655, -0.1],
    'boots',
    { tag: 'leather' },
  )
  side(
    'toe',
    'toe_cap',
    [0.053, 0.137],
    [0.022, 0.0555],
    [-0.1735, -0.13],
    'boots',
    { tag: 'cap' },
  )
}

// --- Geometry helpers ---------------------------------------------------------

/** Rotation matrix rows for Blockbench cube Euler degrees (ZYX order). */
function rotationRows([rx, ry, rz]: number[]): number[][] {
  const [cx, cy, cz] = [rx!, ry!, rz!].map((v) => Math.cos(v * DEG)) as Vec3
  const [sx, sy, sz] = [rx!, ry!, rz!].map((v) => Math.sin(v * DEG)) as Vec3
  return [
    [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx],
    [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx],
    [-sy, cy * sx, cy * cx],
  ]
}

const apply = (rows: number[][], v: number[]) =>
  rows.map((row) => row[0]! * v[0]! + row[1]! * v[1]! + row[2]! * v[2]!)
const applyInverse = (rows: number[][], v: number[]) =>
  [0, 1, 2].map(
    (c) => rows[0]![c]! * v[0]! + rows[1]![c]! * v[1]! + rows[2]![c]! * v[2]!,
  )

/** Face frames: outward normal, then [top-left, top-right, bottom-left] corners. */
const FACES: Record<
  string,
  [normal: number[], frame: (ends: [number[], number[]]) => number[][]]
> = {
  north: [
    [0, 0, -1],
    ([a, b]) => [
      [b[0], b[1], a[2]],
      [a[0], b[1], a[2]],
      [b[0], a[1], a[2]],
    ],
  ],
  south: [
    [0, 0, 1],
    ([a, b]) => [
      [a[0], b[1], b[2]],
      [b[0], b[1], b[2]],
      [a[0], a[1], b[2]],
    ],
  ],
  east: [
    [1, 0, 0],
    ([a, b]) => [
      [b[0], b[1], b[2]],
      [b[0], b[1], a[2]],
      [b[0], a[1], b[2]],
    ],
  ],
  west: [
    [-1, 0, 0],
    ([a, b]) => [
      [a[0], b[1], a[2]],
      [a[0], b[1], b[2]],
      [a[0], a[1], a[2]],
    ],
  ],
  up: [
    [0, 1, 0],
    ([a, b]) => [
      [a[0], b[1], a[2]],
      [b[0], b[1], a[2]],
      [a[0], b[1], b[2]],
    ],
  ],
  down: [
    [0, -1, 0],
    ([a, b]) => [
      [b[0], a[1], a[2]],
      [a[0], a[1], a[2]],
      [b[0], a[1], b[2]],
    ],
  ],
}
const MIRROR_FACE: Record<string, string> = { east: 'west', west: 'east' }

const swapSide = (name: string) => name.replace(/_right$/, '_left')

function mirrorCube(source: CubeSpec): CubeSpec {
  return {
    ...source,
    bone: swapSide(source.bone),
    name: swapSide(source.name),
    from: [-source.to[0]!, source.from[1]!, source.from[2]!],
    to: [-source.from[0]!, source.to[1]!, source.to[2]!],
    rotation: [source.rotation[0]!, -source.rotation[1]!, -source.rotation[2]!],
    source,
  }
}

function finalise(cube: CubeSpec) {
  const entry = cube as BodyCube
  entry.pivot = entry.from.map((v, i) => (v + entry.to[i]!) / 2)
  entry.half = entry.from.map((v, i) => (entry.to[i]! - v) / 2)
  entry.radius2 = entry.half.reduce((sum, v) => sum + v * v, 0)
  entry.rows = rotationRows(entry.rotation)
}

function contains(entry: BodyCube, point: number[], margin = 0) {
  const dx = point[0]! - entry.pivot[0]!
  const dy = point[1]! - entry.pivot[1]!
  const dz = point[2]! - entry.pivot[2]!
  if (dx * dx + dy * dy + dz * dz > entry.radius2) return false
  const local = applyInverse(entry.rows, [dx, dy, dz])
  return local.every((v, i) => Math.abs(v) < entry.half[i]! - margin)
}

// --- Painting -----------------------------------------------------------------

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v))
const smooth = (lo: number, hi: number, v: number) => {
  const t = clamp((v - lo) / (hi - lo), 0, 1)
  return t * t * (3 - 2 * t)
}

function hash(x: number, y: number, z: number) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

/** Trilinear value noise in [-1, 1]; `cell` in metres. */
function noise(point: number[], cell: number) {
  const p = point.map((v) => v / cell + 100)
  const base = p.map(Math.floor)
  const f = p.map((v, i) => smooth(0, 1, v - base[i]!))
  let sum = 0
  for (let corner = 0; corner < 8; corner++) {
    const o = [corner & 1, (corner >> 1) & 1, corner >> 2]
    const weight = o.reduce((w, on, i) => w * (on ? f[i]! : 1 - f[i]!), 1)
    sum += weight * hash(base[0]! + o[0]!, base[1]! + o[1]!, base[2]! + o[2]!)
  }
  return sum * 2 - 1
}

/** Colour ramps, dark to light, shadows cooler than lights. */
const RAMPS: Record<string, string[]> = {
  shirt: ['#23291f', '#303827', '#3e4730', '#4c5638', '#5a6442', '#69724e'],
  shirtDark: ['#191d18', '#22271f', '#2c3228', '#363d30', '#41493a', '#4d5545'],
  trouser: ['#2c271e', '#3b3427', '#4b4332', '#5c523d', '#6c6149', '#7c7056'],
  trouserDark: [
    '#211d18',
    '#2c2720',
    '#383229',
    '#453e33',
    '#524a3d',
    '#5f5647',
  ],
  belt: ['#121312', '#1a1c1a', '#232523', '#2d2f2c', '#383a36', '#454742'],
  metal: ['#26282a', '#3a3d3f', '#525658', '#6d7173', '#8b8f8f', '#acaea9'],
  skin: ['#593829', '#7d503a', '#9f694c', '#be835f', '#d69d74', '#eab58b'],
  stubble: ['#4f352b', '#6b4a39', '#885f49', '#a27659', '#b98a68', '#ce9d77'],
  lip: ['#562c23', '#733e30', '#90503d', '#a8644c', '#be785d', '#d18d6e'],
  nail: ['#9c664b', '#b88162', '#d39e7a', '#e8b691', '#f9cca6', '#ffdeb9'],
  hair: ['#120e0c', '#1d1612', '#2a2019', '#392b21', '#49382b', '#5b4736'],
  leather: ['#1c140f', '#291d15', '#39281d', '#4c3627', '#5f4431', '#75553e'],
  nylon: ['#161614', '#20201d', '#2b2b27', '#373631', '#44423c', '#524f48'],
  lace: ['#2b2720', '#3b362c', '#4d473a', '#5f5848', '#726a57', '#857c67'],
  rubber: ['#0d0e0e', '#151616', '#1e1f1f', '#282a29', '#333534', '#404241'],
}
/** Tones of a dye around its mid tone, dark to light. */
const DYE_TONES = [0.5, 0.66, 0.83, 1, 1.18, 1.4]
const dyeRamp = (hex: string) =>
  DYE_TONES.map(
    (tone) =>
      `#${rgb(hex)
        .map((v) => clamp(Math.round(v * tone + (tone - 0.5) * 8), 0, 255))
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('')}`,
  )
const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

function shade(ramp: string, value: number) {
  const colours = RAMPS[ramp]!
  const index = clamp(Math.round(value), 0, colours.length - 1)
  return rgb(colours[index]!)
}

/** Cloth folds: slanted ridges fading away from the joints that bend. */
function folds(point: number[], centres: number[][]) {
  let sum = 0
  for (const [y, reach, frequency, slant] of centres as [
    number,
    number,
    number,
    number,
  ][]) {
    const fade = 1 - smooth(0, reach, Math.abs(point[1]! - y))
    if (fade <= 0) continue
    const lateral = Math.abs(point[0]!) * slant + point[2]! * 0.35
    const wave = Math.sin(
      (point[1]! + lateral) * frequency + noise(point, 0.05) * 1.6,
    )
    sum += fade * wave
  }
  return sum
}

const SHIRT_FOLDS = [
  [1.08, 0.12, 150, 0.5],
  [1.22, 0.1, 140, 0.4],
  [1.42, 0.06, 110, -0.6],
]
const TROUSER_FOLDS = [
  [0.88, 0.1, 120, -0.7],
  [0.5, 0.13, 130, 0.5],
  [0.2, 0.12, 150, 0.4],
]

/** Thread grain, felt more than seen. */
const weave = (texel: Texel) => (hash(texel.i, texel.j, 13) - 0.5) * 0.35

function onEdge({ i, j, w, h }: Texel, inset = 0) {
  return (
    i === inset || j === inset || i === w - 1 - inset || j === h - 1 - inset
  )
}

const PAINTERS: Record<string, Painter> = {
  shirt(point, texel) {
    return [
      'shirt',
      2.75 +
        noise(point, 0.045) * 0.5 +
        folds(point, SHIRT_FOLDS) * 0.42 +
        weave(texel),
    ]
  },
  yoke(point, texel) {
    return ['shirtDark', 3.1 + noise(point, 0.03) * 0.45 + weave(texel) * 2]
  },
  panel(point, texel) {
    const stitch = onEdge(texel) && texel.w > 3 && texel.h > 3
    if (stitch) return ['shirtDark', (texel.i + texel.j) % 2 ? 4.4 : 1.8]
    return [
      'shirtDark',
      2.7 + noise(point, 0.03) * 0.5 + (texel.j % 2 ? 0.35 : -0.2),
    ]
  },
  rib(point, texel) {
    return ['shirtDark', texel.i % 2 ? 3.4 : 2.1]
  },
  placket(point, texel) {
    return ['shirtDark', texel.i === Math.floor(texel.w / 2) ? 4.6 : 2.3]
  },
  loop_field(point, texel) {
    return [
      'shirtDark',
      onEdge(texel) ? 1.4 : 2.6 + (hash(texel.i, texel.j, 7) - 0.5) * 1.8,
    ]
  },
  trouser(point, texel) {
    const seam =
      Math.abs(point[2] - 0.004) < 0.008 &&
      Math.abs(texel.normal[0]) > 0.8 &&
      point[1] < 0.9
    return [
      'trouser',
      2.8 +
        noise(point, 0.05) * 0.5 +
        folds(point, TROUSER_FOLDS) * 0.45 +
        weave(texel) -
        (seam ? 0.9 : 0),
    ]
  },
  trouser_dark(point, texel) {
    return [
      'trouserDark',
      (onEdge(texel) && texel.h > 2 ? 4 : 3) +
        noise(point, 0.03) * 0.5 +
        weave(texel),
    ]
  },
  pocket_trouser(point, texel) {
    if (texel.w > 5 && texel.i === Math.floor(texel.w / 2))
      return ['trouser', 1.9]
    return [
      'trouser',
      (onEdge(texel) ? 3.7 : 2.9) + noise(point, 0.04) * 0.5 + weave(texel),
    ]
  },
  belt(point, texel) {
    return ['belt', texel.j % 2 ? 3.4 : 2.4]
  },
  buckle(point, texel) {
    return ['metal', onEdge(texel) ? 3.4 : 1.6]
  },
  metal() {
    return ['metal', 4]
  },

  skin(point) {
    return paintFace(point)
  },
  nose(point, texel) {
    const [ramp, value] = paintFace(point, !texel.female)
    const nostril =
      texel.normal[1] < -0.8 && Math.abs(Math.abs(point[0]) - 0.009) < 0.005
    return [ramp, nostril ? 0 : value + (texel.normal[1] > 0.8 ? 0.4 : -0.1)]
  },
  bare_skin(point) {
    return paintFace(point, false)
  },
  lip(point) {
    return [
      'lip',
      3.2 +
        noise(point, 0.012) * 0.5 -
        smooth(0.012, 0.026, Math.abs(point[0])),
    ]
  },
  mouth() {
    return ['lip', 0.2]
  },
  ear(point, texel) {
    const hollow = !onEdge(texel) && Math.abs(texel.normal[0]) > 0.7
    return ['skin', hollow ? 2 : 3.4]
  },
  hand(point, texel) {
    const tendon = texel.normal[0] > 0.8 && texel.i % 2 === 0 ? 0.35 : 0
    const palmLine =
      texel.normal[0] < -0.8 &&
      Math.abs(point[1] - 0.872 + point[2] * 0.4) < 0.004
    return [
      'skin',
      3.2 + noise(point, 0.02) * 0.45 + tendon - (palmLine ? 1 : 0),
    ]
  },
  finger(point, texel) {
    return [
      'skin',
      3.1 + noise(point, 0.012) * 0.45 - (texel.j === texel.h - 1 ? 0.7 : 0),
    ]
  },
  knuckle() {
    return ['skin', 3.9]
  },
  nail() {
    return ['nail', 3.2]
  },

  hair(point, texel) {
    const strand = hash(
      Math.round((point[0] + point[2] * 0.25) * 128),
      Math.round(point[2] * 30),
      3,
    )
    return ['hair', 1.6 + strand * 2.6 + (texel.normal[1] > 0.8 ? 0.4 : 0)]
  },
  fade(point, texel) {
    // Clipped sides: dense hair on top, scalp showing through downwards.
    const density =
      smooth(1.6, 1.735, point[1]) + (hash(texel.i, texel.j, 11) - 0.5) * 0.35
    if (density > 0.62) return ['hair', 1.7 + noise(point, 0.012) * 0.8]
    if (density > 0.3) return ['stubble', 0.2 + noise(point, 0.01) * 0.5]
    return ['stubble', 1.3 + noise(point, 0.01) * 0.4]
  },
  brow(point) {
    return ['hair', 1.5 + noise(point, 0.008) * 0.9]
  },
  eye(point, texel) {
    return paintEye(texel)
  },

  leather(point, texel) {
    const scuff = hash(texel.i, texel.j, 5) > 0.93 ? 1.1 : 0
    return ['leather', 2.6 + noise(point, 0.03) * 0.8 + scuff]
  },
  cap(point, texel) {
    return ['leather', (texel.j === 0 ? 4 : 2.2) + noise(point, 0.02) * 0.5]
  },
  padding(point, texel) {
    return ['nylon', texel.i % 4 === 0 ? 1.4 : 3]
  },
  nylon(point, texel) {
    return ['nylon', 2.7 + ((texel.i + texel.j) & 1 ? 0.5 : -0.4)]
  },
  lace(point, texel) {
    return ['lace', texel.i % 2 ? 4.2 : 3]
  },
  rubber_sole(point, texel) {
    const groove = texel.normal[1] === 0 && texel.i % 3 === 0
    return ['rubber', (groove ? 1 : 2.9) + noise(point, 0.02) * 0.5]
  },
}

/** Skin of the head and neck: complexion zones placed in world space. */
function paintFace(point: number[], beard = true): [string, number] {
  const [px, y, z] = point as Vec3
  const x = Math.abs(px)
  const front = z < -0.05
  let value = 3.25 + noise(point, 0.022) * 0.35 + noise(point, 0.009) * 0.1

  if (y < 1.53) return ['skin', value - 0.5]
  // Beard shadow: jaw, chin and moustache area, broken up at its border.
  const jawLine =
    1.6 + smooth(0.03, 0.07, x) * 0.022 + noise(point, 0.012) * 0.007
  const moustache = front && x < 0.03 && y > 1.594 && y < 1.611
  if (
    beard &&
    ((y < jawLine &&
      z < 0.02 &&
      !(front && x < 0.028 && y > 1.572 && y < 1.598)) ||
      moustache)
  ) {
    return [
      'stubble',
      value +
        0.2 +
        (hash(Math.round(px * 128), Math.round(y * 128), 2) - 0.5) * 1.1,
    ]
  }
  if (front && y > 1.648 && y < 1.664 && x > 0.012 && x < 0.056) value -= 0.75
  if (front && y > 1.63 && y < 1.65 && x > 0.03) value += 0.2
  if (front && Math.abs(y - 1.727) < 0.004 && x < 0.045) value -= 0.55
  return ['skin', value]
}

/** Eye seen from the front: lash line, sclera, iris with a pupil and a glint. */
const EYE_ROWS = ['LLLLL', 'sIPIw', 'sIIIs']
const EYE_COLOURS: Record<string, string> = {
  L: '#1c1310',
  s: '#b9aea2',
  w: '#cfc7bb',
  I: '#3d5452',
  P: '#0f1413',
}

function paintEye({ i, j, w, h, face }: Texel) {
  if (face !== 'north') return rgb(EYE_COLOURS.s!)
  const row = EYE_ROWS[Math.floor((j / h) * EYE_ROWS.length)]!
  return rgb(EYE_COLOURS[row[Math.floor((i / w) * row.length)]!]!)
}

/** Fraction of a short-range hemisphere blocked by neighbouring cubes. */
const AO_DIRECTIONS: Vec3[] = []
for (let ring = 1; ring <= 3; ring++) {
  for (let step = 0; step < 6; step++) {
    const tilt = (ring * 25 - 10) * DEG
    const turn = (step / 6 + ring * 0.1) * Math.PI * 2
    AO_DIRECTIONS.push([
      Math.sin(tilt) * Math.cos(turn),
      Math.cos(tilt),
      Math.sin(tilt) * Math.sin(turn),
    ])
  }
}
const AO_STRENGTH = 2
const AO_DISTANCES = [0.004, 0.01, 0.02, 0.035]

function occlusion(
  point: number[],
  worldNormal: number[],
  neighbours: BodyCube[],
) {
  const normal = worldNormal as Vec3
  const tangent: Vec3 = Math.abs(normal[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  const u: Vec3 = [
    tangent[1] * normal[2] - tangent[2] * normal[1],
    tangent[2] * normal[0] - tangent[0] * normal[2],
    tangent[0] * normal[1] - tangent[1] * normal[0],
  ]
  const v = [
    normal[1] * u[2] - normal[2] * u[1],
    normal[2] * u[0] - normal[0] * u[2],
    normal[0] * u[1] - normal[1] * u[0],
  ]
  let blocked = 0
  for (const [a, b, c] of AO_DIRECTIONS) {
    const hit = AO_DISTANCES.findIndex((distance) => {
      const sample = point.map(
        (p, i) => p + (u[i]! * a + normal[i]! * b + v[i]! * c) * distance,
      )
      return neighbours.some((other) => contains(other, sample))
    })
    if (hit >= 0) blocked += 1 - hit / AO_DISTANCES.length
  }
  return blocked / AO_DIRECTIONS.length
}

// --- Assembly -------------------------------------------------------------------

/** Texel grid of one face of a cube, or null when the face is buried. */
function buildIsland(
  entry: BodyCube,
  face: string,
  density: number,
  all: BodyCube[],
): Island | null {
  const [normal, frame] = FACES[face]!
  const [tl, tr, bl] = frame([entry.from, entry.to]) as [
    number[],
    number[],
    number[],
  ]
  const across = tr.map((v, i) => v - tl[i]!)
  const down = bl.map((v, i) => v - tl[i]!)
  const w = Math.max(1, Math.round(Math.hypot(...across) * density))
  const h = Math.max(1, Math.round(Math.hypot(...down) * density))
  const worldNormal = apply(entry.rows, normal)
  const toWorld = (s: number, t: number) => {
    const local = tl.map(
      (v, i) => v + across[i]! * s + down[i]! * t - entry.pivot[i]!,
    )
    return apply(entry.rows, local).map((v, i) => v + entry.pivot[i]!)
  }
  // Cubes of one bone never move apart, so what they hide stays hidden.
  const sameBone = all.filter(
    (other) => other !== entry && other.bone === entry.bone,
  )
  let visible = false
  for (let s = 0; s <= 6 && !visible; s++) {
    for (let t = 0; t <= 6 && !visible; t++) {
      const point = toWorld(
        clamp(s / 6, 0.001, 0.999),
        clamp(t / 6, 0.001, 0.999),
      )
      visible = !sameBone.some((other) => contains(other, point, 0.0002))
    }
  }
  if (!visible) return null
  // `x` and `y` are filled by `packIslands`.
  return { entry, face, w, h, worldNormal, toWorld } as Island
}

function paintIsland(
  island: Island,
  pixels: Uint8Array,
  size: number,
  all: BodyCube[],
  female: boolean,
) {
  const { entry, face, w, h, worldNormal, toWorld, x, y } = island
  const reach = 0.05
  const neighbours = all.filter(
    (other) =>
      other !== entry &&
      other.pivot.every(
        (v, i) =>
          Math.abs(v - entry.pivot[i]!) <
          Math.hypot(...other.half) + Math.hypot(...entry.half) + reach,
      ),
  )
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const point = toWorld((i + 0.5) / w, (j + 0.5) / h)
      const texel = { i, j, w, h, face, normal: worldNormal, female }
      const painted = PAINTERS[entry.tag]!(point, texel)
      let colour = painted as number[]
      if (typeof painted[0] === 'string') {
        const [ramp, value] = painted as [string, number]
        const dark = occlusion(point, worldNormal, neighbours) * AO_STRENGTH
        const top = worldNormal[1]! * 0.35
        colour = shade(ramp, value + top - dark)
      }
      pixels.set([...colour, 255], ((y + j) * size + x + i) * 4)
    }
  }
}

/** Shelf packing, tallest first. */
function packIslands(islands: Island[], size: number, material: string) {
  let x = 0
  let y = 0
  let shelf = 0
  for (const island of [...islands].sort((a, b) => b.h - a.h || b.w - a.w)) {
    if (x + island.w > size) {
      x = 0
      y += shelf
      shelf = 0
    }
    if (y + island.h > size)
      throw new Error(`${material}: UV islands overflow ${size}px`)
    Object.assign(island, { x, y })
    x += island.w
    shelf = Math.max(shelf, island.h)
  }
  return y + shelf
}

/**
 * The hair bitmap repainted for every other dye. Only the hair ramp changes:
 * the eyes and the clipped scalp that share the bitmap keep their colours.
 */
function paintDyes(
  islands: Island[],
  size: number,
  all: BodyCube[],
  female: boolean,
) {
  const natural = RAMPS.hair!
  const dyes = Object.values(HAIR_DYES)
    .filter(({ id }) => id !== DEFAULT_HAIR_DYE)
    .map(({ id, color }): [string, Buffer] => {
      RAMPS.hair = dyeRamp(color)
      const pixels = new Uint8Array(size * size * 4)
      for (const island of islands) {
        paintIsland(island, pixels, size, all, female)
      }
      return [id, encodePng(size, size, pixels)]
    })
  RAMPS.hair = natural
  return dyes
}

/** Pairs of visible, overlapping faces on the same plane: they would flicker. */
function findCoplanarFaces(all: BodyCube[]) {
  const AXES: Record<string, [axis: number, end: number]> = {
    north: [2, 0],
    south: [2, 1],
    west: [0, 0],
    east: [0, 1],
    down: [1, 0],
    up: [1, 1],
  }
  const upright = all.filter((entry) => entry.rotation.every((v) => v === 0))
  const found: string[] = []
  upright.forEach((a, index) => {
    for (const b of upright.slice(index + 1)) {
      for (const [face, [axis, end]] of Object.entries(AXES)) {
        const plane = [a, b].map((e) => (end ? e.to : e.from)[axis]!)
        if (Math.abs(plane[0]! - plane[1]!) > 0.0004) continue
        const [low, high] = [0, 1, 2]
          .filter((i) => i !== axis)
          .map((i): [number, number] => [
            Math.max(a.from[i]!, b.from[i]!),
            Math.min(a.to[i]!, b.to[i]!),
          ])
          .reduce<[number[], number[]]>(
            (acc, [lo, hi]) => [
              [...acc[0], lo],
              [...acc[1], hi],
            ],
            [[], []],
          )
        if (low.some((lo, i) => high[i]! - lo < 0.0005)) continue
        const centre = low.map((lo, i) => (lo + high[i]!) / 2)
        centre.splice(axis, 0, plane[0]! + (end ? 0.0006 : -0.0006))
        if (!all.some((other) => contains(other, centre)))
          found.push(`${a.name}/${b.name}:${face}`)
      }
    }
  })
  return found
}

/** Cubes of the male body, the only one modelled so far. */
function describeMaleBody() {
  buildHead()
  buildNeck()
  buildTorso()
  buildArms()
  buildHands()
  buildLegs()
  buildFeet()
}

/**
 * Cubes, bitmaps and contact volumes of a body. Another body (see "Body
 * variants" in `docs/character-base.md`) only brings its own description: the
 * rig, the materials and the clips are shared.
 */
export function buildCharacterBase(
  describeBody: () => void = describeMaleBody,
  { female = false, materials = MATERIALS } = {},
) {
  cubes.length = 0
  describeBody()
  // `finalise` below completes every entry into a `BodyCube`.
  const all = cubes.flatMap((entry) =>
    entry.mirrored ? [entry, mirrorCube(entry)] : [entry],
  ) as BodyCube[]
  all.forEach(finalise)

  const textures: Record<string, Bitmap> = {}
  const facesOf = new Map<BodyCube, Record<string, number[]>>()
  for (const [material, { size, density }] of Object.entries(materials)) {
    const islands = all
      .filter((entry) => entry.material === material && !entry.source)
      .flatMap((entry) =>
        Object.keys(FACES)
          .map((face) => buildIsland(entry, face, density, all))
          .filter((island) => island !== null),
      )
    const usedRows = packIslands(islands, size, material)
    const pixels = new Uint8Array(size * size * 4)
    for (const island of islands) {
      paintIsland(island, pixels, size, all, female)
      const k = UV_SPACE / size
      const { x, y, w, h, face, entry } = island
      if (!facesOf.has(entry)) facesOf.set(entry, {})
      facesOf.get(entry)![face] = [x * k, y * k, (x + w) * k, (y + h) * k]
    }
    textures[material] = { size, usedRows, png: encodePng(size, size, pixels) }
    if (material === 'hair') {
      textures[material]!.dyes = paintDyes(islands, size, all, female)
    }
  }

  const specs = all.map((entry) => {
    const faces: Record<string, FaceSpec> = {}
    const painted = facesOf.get(entry.source ?? entry) ?? {}
    for (const face of Object.keys(FACES)) {
      const uv = painted[entry.source ? (MIRROR_FACE[face] ?? face) : face]
      if (!uv) {
        faces[face] = { uv: [0, 0, 0, 0], texture: null }
      } else {
        const [u0, v0, u1, v1] = uv as [number, number, number, number]
        faces[face] = {
          uv: entry.source ? [u1, v0, u0, v1] : uv,
          texture: entry.material,
        }
      }
    }
    return {
      name: entry.name,
      parent: entry.bone,
      from: entry.from,
      to: entry.to,
      origin: entry.pivot,
      rotation: entry.rotation,
      faces,
    }
  })
  const volumes = all.map((entry) => ({
    bone: entry.bone,
    corners: Array.from({ length: 8 }, (_, corner) =>
      apply(
        entry.rows,
        entry.half.map((v, i) => ((corner >> i) & 1 ? v : -v)),
      ).map((v, i) => v + entry.pivot[i]!),
    ),
  }))
  return { specs, textures, volumes, coplanar: findCoplanarFaces(all) }
}

// --- Clips --------------------------------------------------------------------------

/** Rest rig of a `.bbmodel`, parents first. */
export function readBones(model: BbModel) {
  const groups = new Map(model.groups.map((group) => [group.uuid, group]))
  const bones = new Map<string, Bone>()
  const visit = (entries: BbOutlinerEntry[], parent: string | null) => {
    for (const entry of entries) {
      const node = typeof entry === 'string' ? undefined : entry
      const group = groups.get(node?.uuid ?? (entry as string))
      if (!group) continue
      // A rig group of a `.bbmodel` always has an origin.
      bones.set(group.name, {
        origin: group.origin!,
        parent,
        uuid: group.uuid,
      })
      visit(node?.children ?? [], group.name)
    }
  }
  visit(model.outliner, null)
  return bones
}

/** Convert a solved clip into the animation shape stored in a `.bbmodel`. */
export function toBlockbenchAnimation(
  { name, length, loop, tracks }: Clip,
  bones: ReadonlyMap<string, Bone>,
) {
  const animators: Record<string, BbAnimator & { keyframes: object[] }> = {}
  for (const { bone, channel, keyframes } of tracks) {
    const animator = (animators[bones.get(bone)!.uuid] ??= {
      name: bone,
      type: 'bone',
      keyframes: [],
    })
    for (const { time, value } of keyframes) {
      animator.keyframes.push({
        channel,
        data_points: [{ x: value[0], y: value[1], z: value[2] }],
        uuid: randomUUID(),
        time,
        interpolation: 'linear',
      })
    }
  }
  return {
    uuid: randomUUID(),
    name,
    loop: loop ? 'loop' : 'once',
    override: false,
    length,
    snapping: 24,
    animators,
  }
}

// --- Blockbench bridge ------------------------------------------------------------

/** One command of the Blockbench bridge; the caller names the result type. */
async function blockbench<T = unknown>(
  action: string,
  params: object = {},
): Promise<T> {
  const response = await fetch(BRIDGE_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action, params }),
  })
  const reply = (await response.json()) as {
    ok: boolean
    error?: string
    result: T
  }
  if (!reply.ok) throw new Error(`Blockbench ${action}: ${reply.error}`)
  return reply.result
}

/** Blockbench rounds what it saves; anything above this is a real change. */
const SIGNATURE_TOLERANCE = 1e-3

/** Rig and clips are contracts: compare them before and after the rebuild. */
/** The `.bbmodel` of the character, whose rig and clips are always present. */
type CharacterModel = BbModel & { animations: BbAnimation[] }
type SignatureEntry = [key: string, values: number[]]

function rigSignature(model: CharacterModel) {
  const round = (value: number) => Math.round(value * 1e4) / 1e4
  const byKey = (a: SignatureEntry, b: SignatureEntry) => (a[0] < b[0] ? -1 : 1)
  const bones = model.groups
    .map((g): SignatureEntry => [
      g.name,
      [...g.origin!, ...(g.rotation ?? [0, 0, 0])].map(Number),
    ])
    .sort(byKey)
  const clips = model.animations
    .flatMap((clip) =>
      Object.values(clip.animators ?? {}).flatMap((animator) =>
        (animator.keyframes ?? []).map((key): SignatureEntry => [
          [
            clip.name,
            round(clip.length!),
            animator.name,
            key.channel,
            round(key.time),
          ].join('|'),
          (['x', 'y', 'z'] as const).map(
            (axis) => Number(key.data_points![0]![axis]) || 0,
          ),
        ]),
      ),
    )
    .sort(byKey)
  return [...bones, ...clips]
}

async function main() {
  const [source, textureFolder, variant] = process.argv.slice(2)
  if (!source || !textureFolder) {
    console.error(
      'Usage: build-character-base.ts <source.bbmodel> <textures-dir> [female]',
    )
    process.exit(1)
  }
  const [sourcePath, texturesDir] = [resolve(source), resolve(textureFolder)]
  const female = variant === 'female'
  const { specs, textures, volumes, coplanar } = female
    ? buildCharacterBase(
        (await import('./female-body.ts')).describeFemaleBody,
        // Long hair needs a larger bitmap than the short cut.
        {
          female,
          materials: { ...MATERIALS, hair: { size: 128, density: 128 } },
        },
      )
    : buildCharacterBase()
  const model = JSON.parse(readFileSync(sourcePath!, 'utf8')) as CharacterModel
  const bones = readBones(model)
  const clips = buildCharacterClips(bones, volumes).map((clip) =>
    toBlockbenchAnimation(clip, bones),
  )
  const owned = new Set(clips.map((clip) => clip.name))
  model.animations = [
    ...model.animations.filter((clip) => !owned.has(clip.name)),
    ...clips,
  ]

  const status = await blockbench<{ has_project: boolean }>('get_status')
  if (status.has_project)
    throw new Error('Blockbench has an open project: close it first')
  const workDir = mkdtempSync(join(tmpdir(), 'character-base-'))
  const workPath = join(workDir, 'character-base.bbmodel')
  writeFileSync(workPath, JSON.stringify(model))
  await blockbench('load_project', { path: workPath })
  // The editor is shared: never write into, or close, a project opened meanwhile.
  const projectId = await blockbench('execute_script', {
    code: 'return Project.uuid',
  })
  const assertOwnProject = async () => {
    const current = await blockbench('execute_script', {
      code: 'return Project && Project.uuid',
    })
    if (current !== projectId)
      throw new Error('Another Blockbench project took the focus')
  }
  try {
    await blockbench('execute_script', {
      code: 'Cube.all.slice().forEach((c) => c.remove()); Texture.all.slice().forEach((t) => t.remove(true)); return true',
    })
    mkdirSync(texturesDir, { recursive: true })
    for (const [name, { size, png, dyes = [] }] of Object.entries(textures)) {
      for (const [dye, bitmap] of dyes) {
        writeFileSync(join(texturesDir, `hair-${dye}.png`), bitmap)
      }
      writeFileSync(join(texturesDir, `${name.replaceAll('_', '-')}.png`), png)
      await blockbench('create_texture', {
        name,
        width: size,
        height: size,
        data_url: `data:image/png;base64,${Buffer.from(png).toString('base64')}`,
      })
    }
    await blockbench('execute_script', {
      code: `Texture.all.forEach((t) => { t.uv_width = t.uv_height = ${UV_SPACE} }); return true`,
    })
    await blockbench('add_cubes', { cubes: specs })
    // Buried faces carry no texture; the bridge would give them the default one.
    await blockbench('execute_script', {
      params: {
        hidden: specs.map((s) => [
          s.name,
          Object.keys(s.faces).filter((f) => !s.faces[f].texture),
        ]),
      },
      code: 'for (const [name, faces] of params.hidden) { const c = Cube.all.find((x) => x.name === name); faces.forEach((f) => { c.faces[f].texture = null }) } Canvas.updateAll(); return true',
    })
    await assertOwnProject()
    const issues = await blockbench<{ by_type: unknown; issues: unknown }>(
      'check_model',
    )
    const saved = await blockbench('execute_script', {
      code: 'return Codecs.project.compile({ raw: false, bitmaps: true, absolute_paths: false })',
    })
    const text = typeof saved === 'string' ? saved : JSON.stringify(saved)
    const [expected, received] = [
      rigSignature(model),
      rigSignature(JSON.parse(text) as CharacterModel),
    ]
    const changed = expected.findIndex(
      ([key, values], i) =>
        key !== received[i]?.[0] ||
        values.some(
          (v, axis) =>
            Math.abs(v - received[i]![1][axis]!) > SIGNATURE_TOLERANCE,
        ),
    )
    if (changed >= 0 || expected.length !== received.length) {
      throw new Error(
        `Rig or clips changed in Blockbench, nothing saved: ${expected[changed]} became ${received[changed]}`,
      )
    }
    writeFileSync(sourcePath, text)
    console.log(
      JSON.stringify({
        cubes: specs.length,
        clips: model.animations.length,
        textures: Object.fromEntries(
          Object.entries(textures).map(([n, t]) => [
            n,
            `${t.usedRows}/${t.size}`,
          ]),
        ),
        coplanar,
        blockbenchCheck: issues.by_type,
        findings: process.env.VERBOSE ? issues.issues : undefined,
      }),
    )
  } finally {
    await assertOwnProject()
    await blockbench('close_project')
    rmSync(workDir, { recursive: true })
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  // Not awaited: `female-body.ts` imports this module back.
  main()
