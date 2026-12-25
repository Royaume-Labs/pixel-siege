/* Sizes and relief of the kingdom. */

/** Half side of what is seen, and of what is played. */
export const HALF = 2000
export const PLAY = 750
export const CASTLE = { x: 0, z: -290, rx: 130, rz: 90, h: 52, slope: 64 }

export const inCity = (x: number, z: number, margin = 0) =>
  Math.abs(x) < PLAY + margin &&
  Math.abs(z) < PLAY + margin &&
  Math.abs(x) + Math.abs(z) < 1260 + margin * 1.4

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

/** Height of the scenery. The town that is played is flat, at zero. */
export function sceneryHeight(x: number, z: number) {
  const dx = Math.max(0, Math.abs(x - CASTLE.x) - CASTLE.rx)
  const dz = Math.max(0, Math.abs(z - CASTLE.z) - CASTLE.rz)
  const d = Math.hypot(dx, dz)
  if (d < CASTLE.slope) {
    if (d === 0) return CASTLE.h
    const rough = valueNoise(x / 14, z / 14) * 5
    return Math.floor((CASTLE.h * (1 - d / CASTLE.slope) + rough) / 4) * 4
  }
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
