/* The thirty species of the kingdom, each in four sizes, made of voxels. */
import * as THREE from 'three'
import { draws } from '../world/royaume/builder.ts'

type Shape =
  | 'round'
  | 'broad'
  | 'oval'
  | 'pine'
  | 'cone'
  | 'column'
  | 'willow'
  | 'dead'
  | 'bush'
  | 'fern'
  | 'stump'
  | 'log'

interface Species {
  shape: Shape
  leaf: [number, number]
  trunk: number
  h: number
  r: number
  tall?: number
  thick?: number
  spots?: number
  fruit?: number
}

const species = (
  shape: Shape,
  leaf: [number, number],
  trunk: number,
  h: number,
  r: number,
  more: Partial<Species> = {},
): Species => ({ shape, leaf, trunk, h, r, ...more })

const SPECIES: readonly Species[] = [
  species('round', [0x4f8a32, 0x437a2c], 0x6b4a30, 5, 3.4),
  species('broad', [0x3e6e2a, 0x35602a], 0x55402c, 5, 4.6, { thick: 2 }),
  species('oval', [0x6a9a3a, 0x5b8a34], 0x8a7a68, 6, 3),
  species('oval', [0x98bc50, 0x84a844], 0xe4e0d4, 7, 2.3, { spots: 0x3a3630 }),
  species('pine', [0x2e5a3a, 0x274e34], 0x6a4630, 9, 3),
  species('cone', [0x24503c, 0x1e4434], 0x50382a, 2, 3.6, { tall: 10 }),
  species('cone', [0x35604a, 0x2b5240], 0x50382a, 2, 2.6, { tall: 14 }),
  species('column', [0x5c8c38, 0x4e7c30], 0x6b5038, 3, 1.6, { tall: 11 }),
  species('column', [0x2c4c30, 0x244028], 0x4a3426, 1, 1.2, { tall: 10 }),
  species('willow', [0x8aa850, 0x769444], 0x5e4a34, 5, 3.8),
  species('round', [0xb03a30, 0xc8502e], 0x57392c, 5, 3),
  species('round', [0xd89a30, 0xc47c28], 0x5e4030, 5, 3),
  species('broad', [0xe6a0b4, 0xd4849c], 0x5a3430, 4, 3.2),
  species('round', [0x5a9038, 0x4c7e30], 0x684830, 3, 2.8, {
    fruit: 0xc8302c,
  }),
  species('dead', [0x6a5a50, 0x5a4a44], 0x5a4c44, 8, 3),
  species('bush', [0x4a7c30, 0x5c8c3a], 0x5a4030, 1, 2),
  species('broad', [0x28481e, 0x223c1a], 0x33261c, 6, 4.4, { thick: 2 }),
  species('round', [0x447830, 0x376828], 0x5a4632, 7, 3.8),
  species('oval', [0x5c8a32, 0x4c7a2a], 0x6c5c48, 8, 2.8),
  species('oval', [0x74a040, 0x628c36], 0x584432, 5, 3.6),
  species('round', [0x356a3a, 0x2c5a32], 0x403428, 6, 2.6),
  species('round', [0x8a6a24, 0x6e7428], 0x4e3826, 5, 4),
  species('cone', [0x6a7a2c, 0x5a6a26], 0x5a402c, 4, 3, { tall: 13 }),
  species('cone', [0x1e4030, 0x183428], 0x7a4228, 8, 3.8, {
    tall: 16,
    thick: 2,
  }),
  species('oval', [0x1c3822, 0x18301e], 0x4a2e22, 2, 2.8),
  species('cone', [0x1e4a28, 0x2a5a2e], 0x4a3626, 1, 2.2, {
    tall: 6,
    fruit: 0xc02828,
  }),
  species('fern', [0x4a8430, 0x3c7228], 0x3c5a28, 1, 2.6),
  species('bush', [0x2a4424, 0x3a3424], 0x3a2a20, 1, 2.8),
  species('stump', [0x55603a, 0x46542e], 0x5a4430, 2, 1.5),
  species('log', [0x55603a, 0x46542e], 0x4e3a2a, 1, 5),
]

export const TREE_SIZES = [0.7, 1, 1.45, 2.05] as const

type Cell = [x: number, y: number, z: number, color: number]

function voxels(sp: Species, k: number, seed: number) {
  const r = draws(seed)
  const cells = new Map<string, Cell>()
  const set = (x: number, y: number, z: number, c: number, trunk = false) => {
    const id = `${x},${y},${z}`
    if (!trunk && cells.has(id)) return
    cells.set(id, [x, y, z, c])
  }
  const h = Math.max(1, Math.round(sp.h * k))
  const R = sp.r * k
  const T = Math.round((sp.tall ?? 0) * k)
  const leafAt = (x: number, y: number, z: number) =>
    set(x, y, z, r.pick(sp.leaf))
  const blob = (cx: number, cy: number, cz: number, rx: number, ry: number) => {
    for (let x = -Math.ceil(rx); x <= rx; x++) {
      for (let y = -Math.ceil(ry); y <= ry; y++) {
        for (let z = -Math.ceil(rx); z <= rx; z++) {
          const d = (x * x + z * z) / (rx * rx) + (y * y) / (ry * ry)
          if (d >= 1 + r.range(-0.25, 0.2)) continue
          if (sp.fruit && r() < 0.05) set(cx + x, cy + y, cz + z, sp.fruit)
          else leafAt(cx + x, cy + y, cz + z)
        }
      }
    }
  }
  const trunkHeight =
    sp.shape === 'cone'
      ? h + Math.round(T * 0.6)
      : h + (sp.shape === 'column' ? T / 2 : 1)
  const thick = (sp.thick ?? 1) + (k > 1.2 ? 1 : 0)
  if (!['bush', 'fern', 'log'].includes(sp.shape)) {
    for (let y = 0; y < trunkHeight; y++) {
      for (let x = 0; x < thick; x++) {
        for (let z = 0; z < thick; z++) {
          const spotted = sp.spots && r() < 0.18
          set(x, y, z, spotted ? sp.spots! : sp.trunk, true)
        }
      }
    }
  }
  switch (sp.shape) {
    case 'round':
      blob(0, h + Math.round(R * 0.6), 0, R, R * 0.85)
      blob(r.int(-2, 2), h + 1, r.int(-2, 2), R * 0.55, R * 0.45)
      blob(r.int(-2, 2), h + Math.round(R), r.int(-2, 2), R * 0.55, R * 0.5)
      break
    case 'broad':
      blob(0, h + 2, 0, R, R * 0.55)
      for (let i = 0; i < 4; i++) {
        blob(r.int(-3, 3), h + r.int(0, 3), r.int(-3, 3), R * 0.5, R * 0.4)
      }
      break
    case 'oval':
      blob(0, h + Math.round(R), 0, R, R * 1.45)
      break
    case 'pine':
      for (let i = 0; i < 3; i++) {
        const x = r.int(-1, 1)
        blob(x, h - i * 2 + 1, r.int(-1, 1), R * (0.55 + i * 0.22), 1.1)
      }
      blob(0, h + 2, 0, R * 0.4, 1.2)
      break
    case 'cone':
      for (let y = 0; y < T; y++) {
        const radius = R * (1 - y / T) - (y % 3 === 2 ? 1 : 0)
        blob(0, h + y, 0, Math.max(0.6, radius), 0.6)
      }
      leafAt(0, h + T, 0)
      break
    case 'column':
      blob(0, h + Math.round(T / 2), 0, R, T / 2 + 0.5)
      break
    case 'willow':
      blob(0, h + 2, 0, R, R * 0.5)
      for (let a = 0; a < 26; a++) {
        const angle = (a / 26) * Math.PI * 2
        const x = Math.round(Math.cos(angle) * R * 0.85)
        const z = Math.round(Math.sin(angle) * R * 0.85)
        const fall = r.int(2, h)
        for (let y = 0; y < fall; y++) set(x, h + 1 - y, z, r.pick(sp.leaf))
      }
      break
    case 'dead':
      for (let i = 0; i < 6; i++) {
        let x = 0
        let z = 0
        let y = r.int(Math.floor(h / 2), h)
        const [dx, dz] = r.pick([
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
        const length = Math.round(R) + r.int(0, 1)
        for (let s = 0; s < length; s++) {
          x += dx
          z += dz
          if (r() < 0.6) y++
          set(x, y, z, sp.trunk, true)
        }
      }
      break
    case 'fern':
      for (let a = 0; a < 8; a++) {
        const angle = (a / 8) * Math.PI * 2
        for (let s = 1; s <= Math.round(R); s++) {
          const x = Math.round(Math.cos(angle) * s)
          leafAt(x, s < R * 0.6 ? 1 : 0, Math.round(Math.sin(angle) * s))
        }
      }
      break
    case 'stump':
      for (let x = -1; x <= thick; x++) {
        for (let z = -1; z <= thick; z++) {
          if (r() < 0.4) set(x, 0, z, r.pick(sp.leaf))
        }
      }
      break
    case 'log': {
      const length = Math.round(R)
      for (let x = -length; x <= length; x++) {
        for (let y = 0; y < thick; y++) {
          set(x, y, 0, r() < 0.25 ? r.pick(sp.leaf) : sp.trunk, true)
        }
      }
      break
    }
    case 'bush':
      blob(0, Math.round(R * 0.4), 0, R, R * 0.7)
      blob(r.int(-2, 2), 0, r.int(-2, 2), R * 0.7, R * 0.6)
      break
  }
  return cells
}

/** Side of a voxel of a tree, in metres. */
const VOXEL = 0.8

const FACES = [
  [
    [1, 0, 0],
    [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
  ],
  [
    [-1, 0, 0],
    [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
  ],
  [
    [0, 1, 0],
    [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
  ],
  [
    [0, 0, 1],
    [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
  ],
  [
    [0, 0, -1],
    [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  ],
] as const

export function treeGeometry(index: number, size: number) {
  const cells = voxels(
    SPECIES[index]!,
    TREE_SIZES[size]!,
    100 + index * 7 + size,
  )
  const position: number[] = []
  const normal: number[] = []
  const uv: number[] = []
  const color: number[] = []
  const indices: number[] = []
  const tint = new THREE.Color()
  const jitter = draws(index * 31 + size)
  for (const [x, y, z, hex] of cells.values()) {
    tint.setHex(hex).multiplyScalar(1 + jitter.range(-0.1, 0.1))
    for (const [out, corners] of FACES) {
      if (cells.has(`${x + out[0]},${y + out[1]},${z + out[2]}`)) continue
      const start = position.length / 3
      corners.forEach((corner, i) => {
        position.push(
          (x + corner[0] - 0.5) * VOXEL,
          (y + corner[1]) * VOXEL,
          (z + corner[2] - 0.5) * VOXEL,
        )
        normal.push(...out)
        uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0)
        color.push(tint.r, tint.g, tint.b)
      })
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
  }
  return indexed(position, normal, uv, color, indices)
}

export function indexed(
  position: number[],
  normal: number[],
  uv: number[],
  color: number[],
  indices: number[],
) {
  const geometry = new THREE.BufferGeometry()
  const attribute = (name: string, values: number[], size: number) =>
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size))
  attribute('position', position, 3)
  attribute('normal', normal, 3)
  attribute('uv', uv, 2)
  attribute('color', color, 3)
  geometry.setIndex(indices)
  return geometry
}

/** A far tree: two cubes in the colour of its leaves. */
export function farTreeGeometry(index: number, size: number) {
  const sp = SPECIES[index]!
  const k = TREE_SIZES[size]!
  const width = sp.r * k * 1.5 * VOXEL
  const height = (sp.h + (sp.tall ?? sp.r)) * k * VOXEL
  const box = new THREE.BoxGeometry(width, height, width).translate(
    0,
    height / 2,
    0,
  )
  const tint = new THREE.Color(sp.leaf[1])
  const count = box.getAttribute('position').count
  const color = Array.from({ length: count }, () => tint.toArray()).flat()
  box.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
  return box
}
