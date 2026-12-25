/* The life, and death, in the streets. */
import { barrel, crate, hangBanner } from './buildings.ts'
import { draws, type Builder, type Draws } from './builder.ts'

const turn =
  (B: Builder, x: number, z: number, dir: number) =>
  (
    k: string,
    a: number,
    v: number,
    c: number,
    l: number,
    h: number,
    w: number,
  ) => {
    const [dx, dz, L, W] = (
      dir === 0
        ? [a, c, l, w]
        : dir === 1
          ? [-a, -c, l, w]
          : dir === 2
            ? [-c, a, w, l]
            : [c, -a, w, l]
    ) as [number, number, number, number]
    B.box(k, x + dx, v, z + dz, L, h, W)
  }
export function bloodPool(B: Builder, x: number, z: number, r: Draws, s = 1) {
  for (let i = 0; i < 6; i++)
    B.box(
      'blood',
      x + r.range(-s, s),
      0.08 + i * 0.004,
      z + r.range(-s, s),
      r.range(0.3, 1.4 * s),
      0.03,
      r.range(0.3, 1.4 * s),
    )
}
export function corpse(B: Builder, x: number, z: number, seed: number) {
  const r = draws(seed),
    b = turn(B, x, z, r.int(0, 3)),
    top = r.pick(['rag', 'ragBrown', 'ragGreen', 'cloth', 'olive']),
    legs = r.pick(['rag', 'ragBrown', 'black'])
  bloodPool(B, x, z, r, 0.9)
  b(top, 0, 0.1, 0, 0.9, 0.32, 0.62)
  b(legs, -0.55, 0.1, 0, 0.25, 0.28, 0.6)
  for (const s of [-1, 1]) {
    const k = r.range(-0.35, 0.35)
    b(legs, -1.05, 0.1, s * 0.18 + k * 0.4, 0.85, 0.22, 0.24)
    b('black', -1.55, 0.1, s * 0.18 + k * 0.6, 0.22, 0.26, 0.28)
    const j = r.range(-0.3, 0.5)
    b(top, j * 0.5, 0.1, s * 0.45, 0.5, 0.2, 0.22)
    b('skin', j, 0.1, s * r.range(0.55, 0.8), 0.45, 0.16, 0.18)
  }
  b('skin', 0.72, 0.1, r.range(-0.15, 0.15), 0.45, 0.38, 0.42)
  b('timber', 0.95, 0.12, 0, 0.14, 0.4, 0.44)
  if (r() < 0.5)
    for (let i = 0; i < 3; i++)
      b('bone', -0.1 + i * 0.18, 0.42, r.range(-0.1, 0.1), 0.08, 0.08, 0.5)
}
export function skeleton(B: Builder, x: number, z: number, seed: number) {
  const r = draws(seed),
    b = turn(B, x, z, r.int(0, 3))
  b('bone', 0.75, 0.08, 0, 0.42, 0.34, 0.4)
  for (const s of [-0.09, 0.09]) b('black', 0.78, 0.4, s, 0.1, 0.04, 0.1)
  b('bone', 0, 0.08, 0, 1, 0.09, 0.1)
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      b('bone', -0.1 + i * 0.17, 0.08, s * 0.2, 0.07, 0.14, 0.3)
  b('bone', -0.55, 0.08, 0, 0.18, 0.14, 0.45)
  for (const s of [-1, 1]) {
    b('bone', -1.05, 0.08, s * r.range(0.15, 0.35), 0.8, 0.09, 0.1)
    b('bone', r.range(-0.2, 0.4), 0.08, s * r.range(0.45, 0.7), 0.6, 0.08, 0.08)
  }
}
export function bones(B: Builder, x: number, z: number, seed: number, n = 14) {
  const r = draws(seed)
  for (let i = 0; i < n; i++) {
    const px = x + r.range(-1.1, 1.1),
      pz = z + r.range(-1.1, 1.1),
      y = 0.08 + Math.max(0, 0.5 - Math.hypot(px - x, pz - z) * 0.4)
    if (r() < 0.5) B.box('bone', px, y, pz, r.range(0.5, 0.9), 0.1, 0.11)
    else B.box('bone', px, y, pz, 0.11, 0.1, r.range(0.5, 0.9))
    if (i % 4 === 0) {
      B.box('bone', px, y + 0.08, pz, 0.36, 0.3, 0.36)
      B.box('black', px, y + 0.18, pz + 0.19, 0.22, 0.08, 0.02)
    }
  }
}
export function cart(
  B: Builder,
  x: number,
  z: number,
  seed: number,
  tipped = false,
) {
  const r = draws(seed),
    b = turn(B, x, z, r.int(0, 3))
  b(
    'plank',
    0,
    tipped ? 0.2 : 0.9,
    0,
    2.6,
    tipped ? 1.4 : 0.2,
    tipped ? 0.25 : 1.4,
  )
  if (!tipped) {
    for (const s of [-0.7, 0.7]) b('timber', 0, 1.1, s, 2.6, 0.5, 0.12)
    for (let i = 0; i < 5; i++)
      b(
        r.pick(['sand', 'moss', 'ragBrown', 'gold']),
        r.range(-0.9, 0.9),
        1.1,
        r.range(-0.4, 0.4),
        0.6,
        0.5,
        0.5,
      )
  }
  for (const s of [-0.85, 0.85])
    for (const [l, h] of [
      [1.1, 0.5],
      [0.5, 1.1],
      [0.88, 0.88],
    ])
      b('timber', -0.4, 0.62 - h / 2, s, l, h, 0.16)
  b('timber', 1.9, 0.7, 0, 1.4, 0.14, 0.14)
  for (let i = 0; i < 9; i++)
    b(
      r.pick(['gold', 'red', 'moss', 'plank']),
      r.range(-2.2, 2.2),
      0.08,
      r.range(0.8, 2.4),
      0.3,
      0.28,
      0.3,
    )
}
export function fireBarrel(B: Builder, x: number, z: number) {
  barrel(B, x, z)
  B.box('ember', x, 1.2, z, 0.55, 0.3, 0.55)
  B.box('ember', x, 1.5, z, 0.25, 0.4, 0.25)
  B.glow(x, 1.9, z, 3.6)
  B.pool(x, 0.15, z, 9)
}
export function well(B: Builder, x: number, z: number) {
  for (const [a, c, w, d] of [
    [0, 1.2, 3, 0.6],
    [0, -1.2, 3, 0.6],
    [1.2, 0, 0.6, 1.8],
    [-1.2, 0, 0.6, 1.8],
  ])
    B.box('stone', x + a, 0, z + c, w, 1.1, d)
  B.box('black', x, 0, z, 1.8, 0.5, 1.8)
  for (const s of [-1.3, 1.3]) B.box('timber', x + s, 1.1, z, 0.25, 2.2, 0.25)
  for (let k = 0; k < 3; k++)
    B.box('roofBrown', x, 3.3 + k * 0.35, z, 3.6 - k, 0.35, 2.6 - k * 0.7)
}
export function cage(B: Builder, x: number, z: number, seed: number) {
  B.box('timber', x, 0, z, 2.4, 0.3, 2.4)
  B.box('timber', x, 2.7, z, 2.4, 0.25, 2.4)
  for (let a = -1.1; a <= 1.1; a += 0.44)
    for (const [u, v] of [
      [a, 1.1],
      [a, -1.1],
      [1.1, a],
      [-1.1, a],
    ])
      B.box('metal', x + u, 0.3, z + v, 0.1, 2.4, 0.1)
  skeleton(B, x, z, seed)
}
export function gibbet(B: Builder, x: number, z: number) {
  B.box('timber', x, 0, z, 0.4, 6, 0.4)
  B.box('timber', x + 1, 5.6, z, 2.4, 0.3, 0.3)
  B.box('metal', x + 2, 4.4, z, 0.08, 1.2, 0.08)
  for (const a of [-0.45, 0.45])
    for (const c of [-0.45, 0.45])
      B.box('metal', x + 2 + a, 2.6, z + c, 0.08, 1.8, 0.08)
  B.box('metal', x + 2, 2.55, z, 1, 0.08, 1)
  B.box('bone', x + 2, 2.65, z, 0.5, 0.6, 0.3)
  B.box('bone', x + 2, 3.3, z, 0.4, 0.4, 0.4)
}
/* guirlande de fanions au-dessus d'une rue (axe x : la corde traverse selon x) */
export function bunting(
  B: Builder,
  x: number,
  z: number,
  len: number,
  y = 6.2,
) {
  B.box('black', x, y + 0.55, z, len, 0.06, 0.06)
  for (let u = -len / 2 + 0.6, i = 0; u < len / 2; u += 1.1, i++) {
    const sag = -Math.cos((u / len) * Math.PI) * 0.7
    B.box('flag', x + u, y + sag * 0.6, z, 0.65, 0.5, 0.05)
    B.box(
      i % 3 ? 'flag' : 'gold',
      x + u,
      y - 0.25 + sag * 0.6,
      z,
      0.32,
      0.25,
      0.05,
    )
  }
}
export function flagPole(B: Builder, x: number, z: number, h = 9) {
  B.box('stoneDark', x, 0, z, 1.1, 0.5, 1.1)
  B.box('black', x, 0, z, 0.22, h, 0.22)
  B.box('gold', x, h, z, 0.45, 0.45, 0.45)
  B.box('black', x, h - 0.4, z, 2, 0.14, 0.14)
  hangBanner(B, x, h - 5.4, z + 0.2, 1.9, 4.9)
}

/* un tas de désordre tiré au sort */
export function litter(B: Builder, x: number, z: number, seed: number) {
  const r = draws(seed),
    k = r.int(0, 11)
  if (k < 3) corpse(B, x, z, seed + 1)
  else if (k === 3) skeleton(B, x, z, seed + 1)
  else if (k === 4) bones(B, x, z, seed + 1, r.int(8, 18))
  else if (k === 5) cart(B, x, z, seed + 1, r() < 0.5)
  else if (k === 6) {
    barrel(B, x, z)
    barrel(B, x + 1, z + 0.3)
    crate(B, x - 1.2, z, 1)
  } else if (k === 7) {
    for (let i = 0; i < 14; i++)
      B.box(
        r.pick(['stoneDark', 'brick', 'timber', 'plank', 'char']),
        x + r.range(-1.5, 1.5),
        0.05,
        z + r.range(-1.5, 1.5),
        r.range(0.2, 0.9),
        r.range(0.15, 0.6),
        r.range(0.2, 0.9),
      )
  } else if (k === 8) bloodPool(B, x, z, r, 1.6)
  else if (k === 9) {
    crate(B, x, z, 1.2)
    crate(B, x + 0.2, z, 0.8, 1.2)
  } else corpse(B, x, z, seed + 1)
}
