/**
 * Cubes of the female body. It shares the rig, the materials, the palette and
 * the clips of the male one: the head and torso are its own, the limbs are
 * slimmed around their own axes so that every bone pivot still fits.
 *
 * Usage:
 *   node tools/character/build-character-base.ts <source.bbmodel> <textures-dir> female
 */

import {
  buildArms,
  buildFeet,
  buildHands,
  buildLegs,
  cube,
  cubes,
  side,
} from './build-character-base.ts'
import type { CubeSpec, Part } from './build-character-base.ts'

/** Run a builder, then rewrite the cubes it declared. */
function reshaped(build: () => void, change: (entry: CubeSpec) => void) {
  const start = cubes.length
  build()
  cubes.slice(start).forEach(change)
}

/** Scale the x or z range of a cube around the axis of its limb. */
function narrow(
  entry: CubeSpec,
  axis: number,
  centre: number,
  factor: number,
  moved = centre,
) {
  for (const corner of [entry.from, entry.to]) {
    corner[axis] = moved + (corner[axis]! - centre) * factor
  }
}

function buildHead() {
  const skin: Part = (name, x, y, z, tag = 'bare_skin', r) =>
    cube('head', name, x, y, z, 'skin', { tag, r })
  const pair: Part = (name, x, y, z, tag = 'bare_skin', r) =>
    side('head', name, x, y, z, 'skin', { tag, r })
  type Strand = (
    name: string,
    x: number[],
    y: number[],
    z: number[],
    r?: number[],
  ) => void
  const hair: Strand = (name, x, y, z, r) =>
    cube('head', name, x, y, z, 'hair', { r })
  const hairs: Strand = (name, x, y, z, r) =>
    side('head', name, x, y, z, 'hair', { r })

  skin('skull', [-0.069, 0.069], [1.592, 1.766], [-0.086, 0.084])
  skin('forehead', [-0.06, 0.06], [1.698, 1.748], [-0.094, -0.078])
  pair('temple', [0.048, 0.071], [1.66, 1.74], [-0.08, 0.0])
  pair(
    'brow_ridge',
    [0.008, 0.06],
    [1.688, 1.701],
    [-0.099, -0.078],
    undefined,
    [0, -5, 3],
  )
  side(
    'head',
    'eyebrow',
    [0.014, 0.056],
    [1.6925, 1.6985],
    [-0.1035, -0.088],
    'hair',
    {
      tag: 'brow',
      r: [0, -6, 8],
    },
  )
  skin('glabella', [-0.009, 0.009], [1.672, 1.7], [-0.102, -0.078])
  side(
    'head',
    'eyeball',
    [0.0145, 0.0515],
    [1.6605, 1.6845],
    [-0.0905, -0.078],
    'hair',
    {
      tag: 'eye',
    },
  )
  pair('eyelid_upper', [0.014, 0.052], [1.6825, 1.689], [-0.096, -0.08])
  side(
    'head',
    'lash',
    [0.014, 0.054],
    [1.6805, 1.684],
    [-0.0975, -0.088],
    'hair',
    {
      tag: 'brow',
      r: [0, -3, 4],
    },
  )
  pair('eyelid_lower', [0.015, 0.051], [1.6545, 1.6615], [-0.094, -0.08])
  skin(
    'nose_bridge',
    [-0.0065, 0.0065],
    [1.632, 1.688],
    [-0.109, -0.084],
    undefined,
    [13, 0, 0],
  )
  skin('nose_tip', [-0.0105, 0.0105], [1.62, 1.636], [-0.121, -0.088], 'nose')
  pair('nostril', [0.006, 0.0155], [1.619, 1.63], [-0.11, -0.086], 'nose')
  pair(
    'cheekbone',
    [0.024, 0.066],
    [1.634, 1.658],
    [-0.0945, -0.07],
    undefined,
    [0, -8, 7],
  )
  pair(
    'cheek',
    [0.026, 0.06],
    [1.582, 1.636],
    [-0.09, -0.03],
    undefined,
    [0, -5, 6],
  )
  skin('muzzle', [-0.031, 0.031], [1.57, 1.622], [-0.099, -0.058])
  skin('lip_upper', [-0.022, 0.022], [1.5885, 1.5965], [-0.106, -0.088], 'lip')
  skin(
    'mouth_line',
    [-0.0235, 0.0235],
    [1.5848, 1.589],
    [-0.1015, -0.088],
    'mouth',
  )
  skin('lip_lower', [-0.019, 0.019], [1.5755, 1.585], [-0.1055, -0.088], 'lip')
  skin('jaw', [-0.042, 0.042], [1.552, 1.6], [-0.089, 0.024])
  pair(
    'jaw_angle',
    [0.032, 0.062],
    [1.568, 1.64],
    [-0.056, 0.026],
    undefined,
    [0, 0, -13],
  )
  skin('chin', [-0.019, 0.019], [1.542, 1.57], [-0.103, -0.068])
  pair(
    'ear',
    [0.068, 0.0815],
    [1.643, 1.688],
    [-0.004, 0.022],
    'ear',
    [0, 14, 0],
  )
  pair(
    'stud',
    [0.079, 0.0845],
    [1.646, 1.653],
    [0.001, 0.008],
    'metal',
    [0, 14, 0],
  )

  // Hair pulled back into a low bun: no loose strand can cross a vest or a pack.
  hair('hair_top', [-0.0735, 0.0735], [1.748, 1.7725], [-0.089, 0.09])
  hair('hair_crown', [-0.056, 0.056], [1.766, 1.779], [-0.078, 0.07])
  hairs('hair_side', [0.056, 0.0745], [1.694, 1.756], [-0.07, 0.088])
  hairs(
    'hair_over_ear',
    [0.062, 0.076],
    [1.678, 1.705],
    [-0.03, 0.07],
    [0, 0, 4],
  )
  hairs(
    'hair_strand',
    [0.06, 0.0735],
    [1.625, 1.72],
    [-0.079, -0.062],
    [0, 0, 3],
  )
  hair('hair_back', [-0.071, 0.071], [1.63, 1.758], [0.064, 0.096])
  hair('hair_nape', [-0.054, 0.054], [1.597, 1.64], [0.062, 0.09])
  hair(
    'hair_sweep_a',
    [-0.07, 0.012],
    [1.732, 1.772],
    [-0.102, -0.068],
    [0, 0, 11],
  )
  hair(
    'hair_sweep_b',
    [0.0, 0.07],
    [1.743, 1.7705],
    [-0.0995, -0.066],
    [0, 0, -13],
  )
  hair('bun_core', [-0.043, 0.043], [1.61, 1.688], [0.088, 0.14])
  hair('bun_wrap', [-0.05, 0.05], [1.627, 1.671], [0.093, 0.132])
  hair('bun_end', [-0.028, 0.028], [1.62, 1.678], [0.135, 0.152])
}

function buildNeck() {
  const part = (name: string, x: number[], y: number[], z: number[]) =>
    cube('neck', name, x, y, z, 'skin', { tag: 'bare_skin' })
  part('neck', [-0.041, 0.041], [1.44, 1.612], [-0.044, 0.054])
  side(
    'neck',
    'neck_side',
    [0.028, 0.047],
    [1.44, 1.58],
    [-0.022, 0.04],
    'skin',
    {
      tag: 'bare_skin',
    },
  )
}

/**
 * A rounded volume under the cloth, built from thin slices whose depth follows
 * half an ellipse above and below `peak`. `z` goes from the body to the apex.
 */
function rounded(
  declare: Part,
  name: string,
  tag: string,
  {
    y,
    peak,
    x,
    z,
    front,
  }: {
    y: [number, number]
    peak: number
    x: [number, number]
    z: [number, number]
    front: boolean
  },
) {
  const slices = 11
  const height = (y[1] - y[0]) / slices
  for (let i = 0; i < slices; i++) {
    const u = (i + 0.5) / slices
    const d = u < peak ? (peak - u) / peak : (u - peak) / (1 - peak)
    const bulge = Math.sqrt(Math.max(0, 1 - d * d * 0.92))
    // Narrower where the volume fades, so it reads round from behind too. The
    // small step per slice keeps two sides off the same plane (no flicker).
    const fade = 1 - bulge
    const apex = z[0] + (z[1] - z[0]) * bulge
    const depth = front ? [apex, z[0]] : [z[0], apex]
    declare(
      `${name}_${i + 1}`,
      [x[0] + fade * 0.024 + i * 0.0021, x[1] - fade * 0.055 - i * 0.0034],
      [y[0] + i * height, y[0] + (i + 1) * height + 0.002],
      depth,
      tag,
    )
  }
}

function buildTorso() {
  const on =
    (bone: string, declare: typeof cube): Part =>
    (name, x, y, z, tag, r) =>
      declare(bone, name, x, y, z, 'outfit', { tag, r })
  const mid = on('chest', cube)
  const pair = on('chest', side)

  mid('chest_upper', [-0.158, 0.158], [1.29, 1.437], [-0.082, 0.082], 'shirt')
  mid('ribcage', [-0.128, 0.128], [1.165, 1.3], [-0.083, 0.074], 'shirt')
  // FR 100E on a 1.78 m frame.
  rounded(pair, 'bust', 'shirt', {
    y: [1.235, 1.415],
    peak: 0.4,
    x: [0.005, 0.138],
    z: [-0.07, -0.18],
    front: true,
  })
  pair(
    'shoulder_yoke',
    [0.04, 0.178],
    [1.414, 1.455],
    [-0.06, 0.059],
    'yoke',
    [0, 0, -13],
  )
  pair('side_panel', [0.112, 0.138], [1.17, 1.31], [-0.044, 0.04], 'panel')
  mid('upper_back', [-0.112, 0.112], [1.325, 1.443], [0.064, 0.096], 'yoke')
  pair(
    'shoulder_blade',
    [0.02, 0.12],
    [1.25, 1.372],
    [0.064, 0.092],
    'shirt',
    [0, 5, 0],
  )
  mid('trapezius', [-0.07, 0.07], [1.43, 1.466], [-0.042, 0.066], 'yoke')

  // Stand collar and a closure running diagonally to the right shoulder.
  mid(
    'collar_front',
    [-0.043, 0.043],
    [1.45, 1.5],
    [-0.062, -0.046],
    'rib',
    [6, 0, 0],
  )
  mid('collar_back', [-0.047, 0.047], [1.458, 1.508], [0.047, 0.064], 'rib')
  pair('collar_side', [0.041, 0.058], [1.453, 1.502], [-0.054, 0.056], 'rib')
  mid('collar_base', [-0.053, 0.053], [1.425, 1.458], [-0.063, -0.04], 'yoke')
  mid(
    'flap',
    [0.012, 0.037],
    [1.386, 1.452],
    [-0.1235, -0.08],
    'placket',
    [0, 0, -16],
  )
  mid('flap_snap', [0.046, 0.056], [1.413, 1.423], [-0.1275, -0.11], 'metal')

  const waist = on('spine', cube)
  waist('abdomen', [-0.108, 0.108], [1.035, 1.18], [-0.075, 0.064], 'shirt')
  waist(
    'waist_cinch',
    [-0.1155, 0.1155],
    [1.072, 1.112],
    [-0.081, 0.07],
    'panel',
  )
  waist(
    'belly_fold',
    [-0.117, 0.117],
    [1.135, 1.165],
    [-0.079, 0.0685],
    'shirt',
    [0, 0, -1.4],
  )

  // Flanks and small of the back: the waist opens into the hips without a step.
  for (const [i, half] of [0.112, 0.118, 0.126].entries()) {
    const top = 1.11 - i * 0.026
    waist(
      `flank_${i + 1}`,
      [-half, half],
      [top - 0.028, top],
      [-0.078 - i * 0.002, 0.0712 + i * 0.007],
      'shirt',
    )
  }

  const hip = on('hips', cube)
  const hips = on('hips', side)
  hip('pelvis', [-0.172, 0.172], [0.885, 1.0], [-0.087, 0.094], 'trouser')
  hip('pelvis_top', [-0.134, 0.134], [0.99, 1.04], [-0.084, 0.086], 'trouser')
  hips(
    'hip_curve',
    [0.12, 0.186],
    [0.868, 0.975],
    [-0.06, 0.08],
    'trouser',
    [0, 0, -5],
  )
  hip('crotch', [-0.046, 0.046], [0.845, 0.93], [-0.072, 0.078], 'trouser')
  hip(
    'waistband',
    [-0.13, 0.13],
    [1.02, 1.066],
    [-0.0875, 0.084],
    'trouser_dark',
  )
  hip('belt', [-0.135, 0.135], [1.028, 1.052], [-0.092, 0.089], 'belt')
  hip(
    'belt_buckle',
    [-0.017, 0.017],
    [1.0245, 1.0555],
    [-0.0995, -0.08],
    'buckle',
  )
  hip('fly', [-0.01, 0.01], [0.915, 1.02], [-0.0905, -0.074], 'trouser_dark')
  hips(
    'hip_pocket',
    [0.108, 0.117],
    [0.928, 1.01],
    [-0.0915, -0.074],
    'trouser_dark',
    [0, 0, 27],
  )

  // Full, round seat, deepest a little under its middle.
  rounded(hips, 'glute', 'trouser', {
    y: [0.8, 1.03],
    peak: 0.43,
    x: [0.0085, 0.17],
    z: [0.0555, 0.149],
    front: false,
  })
}

/** Sleeves rolled above the elbow, the forearms bare. */
function buildSlimArms() {
  reshaped(buildArms, (entry) => {
    if (entry.bone.startsWith('arm_lower') && entry.to[1]! < 1.175) {
      entry.material = 'skin'
      entry.tag = 'hand'
      narrow(entry, 0, 0.23, 0.94)
      narrow(entry, 2, 0, 0.94)
    }
    narrow(entry, 0, 0.23, 0.83, 0.218)
    narrow(entry, 2, 0, 0.82)
  })
  side(
    'arm_lower',
    'sleeve_roll',
    [0.1765, 0.263],
    [1.158, 1.198],
    [-0.0475, 0.046],
    'outfit',
    {
      tag: 'rib',
    },
  )
}

/** [height, value] points of the leg profile, ankle to hip. */
const LEG_WIDTH: [number, number][] = [
  [0.17, 0.82],
  [0.37, 0.93],
  [0.49, 0.86],
  [0.66, 1.04],
  [0.82, 1.19],
]
const LEG_DEPTH: [number, number][] = [
  [0.17, 0.84],
  [0.37, 0.95],
  [0.49, 0.86],
  [0.66, 1.02],
  [0.82, 1.17],
]
const LEG_AXIS: [number, number][] = [
  [0.49, 0.095],
  [0.82, 0.1],
]

/** Value of a profile at a height, linear between its points. */
function along(points: [number, number][], height: number) {
  const next = points.findIndex(([y]) => y >= height)
  if (next === 0) return points[0]![1]
  if (next < 0) return points.at(-1)![1]
  const [[y0, v0], [y1, v1]] = [points[next - 1]!, points[next]!]
  return v0 + ((v1 - v0) * (height - y0)) / (y1 - y0)
}

export function describeFemaleBody() {
  buildHead()
  buildNeck()
  buildTorso()
  buildSlimArms()
  reshaped(buildHands, (entry) => {
    narrow(entry, 0, 0.23, 0.86, 0.218)
    narrow(entry, 2, -0.01, 0.9)
  })
  reshaped(buildLegs, (entry) => {
    // One taper from the hips to the ankle, so the legs carry the hip line down.
    const height = (entry.from[1]! + entry.to[1]!) / 2
    narrow(entry, 0, 0.095, along(LEG_WIDTH, height), along(LEG_AXIS, height))
    narrow(entry, 2, 0, along(LEG_DEPTH, height))
  })
  reshaped(buildFeet, (entry) => {
    narrow(entry, 0, 0.095, 0.87)
    narrow(entry, 2, 0, 0.91)
  })
}
