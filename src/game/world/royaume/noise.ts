/** Seeded generator: the same map for every player of a run. */
export const seeded = (seed: number) => {
  let a = seed >>> 0

  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)

  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))

  return t * t * (3 - 2 * t)
}

/** Value noise, 0 to 1. */
export const noise = (x: number, y: number) => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const u = smoothstep(0, 1, x - ix)
  const v = smoothstep(0, 1, y - iy)
  const top = hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u
  const low = hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u

  return top * (1 - v) + low * v
}

export const fbm = (x: number, y: number, octaves = 4) => {
  let sum = 0
  let gain = 0.5

  for (let i = 0; i < octaves; i++) {
    sum += noise(x, y) * gain
    x = x * 2.03 + 17.1
    y = y * 2.03 - 9.7
    gain *= 0.5
  }

  return sum / (1 - gain * 2)
}

/** Sharp crests, 0 to 1. */
export const ridged = (x: number, y: number, octaves = 5) => {
  let sum = 0
  let gain = 0.55
  let weight = 1
  let total = 0

  for (let i = 0; i < octaves; i++) {
    const r = (1 - Math.abs(noise(x, y) * 2 - 1)) ** 2
    sum += r * gain * weight
    total += gain
    weight = Math.min(1, r * 1.6)
    x = x * 2.1 + 5.3
    y = y * 2.1 + 11.9
    gain *= 0.5
  }

  return sum / total
}
