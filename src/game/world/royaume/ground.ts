/* Sizes and relief of the kingdom. */

/** Half side of what is seen, and of what is played. */
export const HALF = 2000
export const PLAY = 750

/** The castle hill, flat on top, and the ramp that climbs it from the south. */
export const HILL = { minx: -180, maxx: 180, minz: -600, maxz: -350, h: 40 }
export const RAMP = { half: 10, top: HILL.maxz, foot: -270 }

/** The throne stands on the dais of the map; its chair faces south. */
export const DAIS = { x: 0, z: -522 }
/** Steps of the dais, as [half width, south edge from its middle, height]. */
const STEPS = [
  [8, 3, 0.39],
  [7, 1.81, 0.81],
  [6, 0.61, 1.19],
  [5, -0.61, 1.61],
] as const

export const inCity = (x: number, z: number, margin = 0) =>
  Math.abs(x) < PLAY + margin && Math.abs(z) < PLAY + margin

/** Height of the ground that is walked on. */
export function groundHeight(x: number, z: number) {
  if (x >= HILL.minx && x <= HILL.maxx && z >= HILL.minz && z <= HILL.maxz) {
    const dx = Math.abs(x - DAIS.x)
    const dz = z - DAIS.z
    let step = 0
    if (dz >= -7) {
      for (const [half, south, h] of STEPS) {
        if (dx <= half && dz <= south) step = h
      }
    }
    return HILL.h + step
  }
  if (Math.abs(x) <= RAMP.half && z > RAMP.top && z < RAMP.foot) {
    return (HILL.h * (RAMP.foot - z)) / (RAMP.foot - RAMP.top)
  }
  return 0
}

const riverX = (z: number) =>
  -950 + Math.sin(z / 260) * 120 + Math.sin(z / 97) * 35

export const isWater = (x: number, z: number) =>
  Math.abs(x - riverX(z)) < 32 || Math.hypot((x - 1150) / 1.4, z + 900) < 190

function lattice(i: number, j: number) {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function valueNoise(x: number, z: number) {
  const i = Math.floor(x)
  const j = Math.floor(z)
  const u = x - i
  const v = z - j
  const s = u * u * (3 - 2 * u)
  const t = v * v * (3 - 2 * v)
  return (
    (lattice(i, j) * (1 - s) + lattice(i + 1, j) * s) * (1 - t) +
    (lattice(i, j + 1) * (1 - s) + lattice(i + 1, j + 1) * s) * t
  )
}

/** Height of the scenery around the town; the town itself lies at zero. */
export function sceneryHeight(x: number, z: number) {
  if (inCity(x, z, 40)) return 0
  if (isWater(x, z)) return -4
  const out = Math.min(
    1,
    Math.max(0, (Math.max(Math.abs(x), Math.abs(z)) - PLAY - 40) / 300),
  )
  const bank = Math.min(1, Math.max(0, (Math.abs(x - riverX(z)) - 40) / 120))
  const mount = Math.max(0, (Math.hypot(x, z) - 1700) / 500)
  const hills =
    (valueNoise(x / 190, z / 190) * 34 + valueNoise(x / 61, z / 61) * 8 - 10) *
      out +
    mount * mount * (50 + valueNoise(x / 120, z / 120) * 110)
  return Math.max(0, Math.round((hills * bank) / 3) * 3)
}
