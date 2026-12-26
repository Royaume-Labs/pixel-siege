/* Buildings and street furniture of the kingdom. All closed: no interiors. */
import { draws, type Builder } from './builder.ts'

export function lamp(B: Builder, x: number, z: number, y = 0, h = 4.6) {
  B.box('black', x, y, z, 0.7, 0.4, 0.7)
  B.box('black', x, y, z, 0.25, h, 0.25)
  B.box('lamp', x, y + h, z, 0.7, 0.8, 0.7)
  B.box('black', x, y + h + 0.8, z, 1, 0.2, 1)
  B.box('black', x, y + h - 0.15, z, 0.9, 0.15, 0.9)
  B.glow(x, y + h + 0.4, z, 4.5)
  B.pool(x, y + 0.12, z, 14)
}
export function flag(B: Builder, x: number, y: number, z: number, s = 1) {
  B.box('black', x, y, z, 0.25 * s, 5 * s, 0.25 * s)
  B.box('flag', x + 1.7 * s, y + 3.3 * s, z, 3.2 * s, 1.6 * s, 0.15)
  B.box('flag', x + 3.8 * s, y + 3.5 * s, z, 1.2 * s, 0.9 * s, 0.15)
  for (const e of [-1, 1])
    B.box(
      'emblem',
      x + 1.7 * s,
      y + 3.45 * s,
      z + e * 0.1,
      1.5 * s,
      1.3 * s,
      0.02,
    )
}
export function hangBanner(
  B: Builder,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  face = 'z',
) {
  if (face === 'z') {
    B.box('banner', x, y, z, w, h, 0.2)
    B.box('gold', x, y + h, z, w + 0.6, 0.3, 0.4)
  }
  /* la couronne ressort aussi au dos */
  else {
    B.box('banner', x, y, z, 0.2, h, w)
    B.box('gold', x, y + h, z, 0.4, 0.3, w + 0.6)
  }
}
export function crenels(
  B: Builder,
  key: string,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  s = 1.6,
) {
  B.box(key, x, y, z, w + 0.8, 1, d + 0.8)
  const nx = Math.max(2, Math.floor(w / (s * 2))),
    nz = Math.max(2, Math.floor(d / (s * 2)))
  for (let i = 0; i <= nx; i++) {
    const px = x - w / 2 + (w * i) / nx
    B.box(key, px, y + 1, z - d / 2, s, s, s * 0.8)
    B.box(key, px, y + 1, z + d / 2, s, s, s * 0.8)
  }
  for (let i = 1; i < nz; i++) {
    const pz = z - d / 2 + (d * i) / nz
    B.box(key, x - w / 2, y + 1, pz, s * 0.8, s, s)
    B.box(key, x + w / 2, y + 1, pz, s * 0.8, s, s)
  }
}
/* toit à pignon en marches ; axis = direction du faîte */
export function gable(
  B: Builder,
  key: string,
  wall: string,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  axis: string,
  step = 0.8,
) {
  const span = axis === 'x' ? d : w,
    n = Math.ceil((span / 2 + 0.5) / step)
  for (let k = 0; k < n; k++) {
    const s = span + 1 - k * step * 2
    if (s <= 0) break
    const len = (axis === 'x' ? w : d) + 0.9
    if (axis === 'x') {
      B.box(key, x, y + k * step, z, len, step, s)
      if (s > 2)
        for (const e of [-1, 1])
          B.box(
            wall,
            x + e * (w / 2 - 0.15),
            y + k * step,
            z,
            0.4,
            step,
            s - 1.6,
          )
    } else {
      B.box(key, x, y + k * step, z, s, step, len)
      if (s > 2)
        for (const e of [-1, 1])
          B.box(
            wall,
            x,
            y + k * step,
            z + e * (d / 2 - 0.15),
            s - 1.6,
            step,
            0.4,
          )
    }
  }
  return n * step
}
function pyramid(
  B: Builder,
  key: string,
  x: number,
  y: number,
  z: number,
  w: number,
  step = 1.2,
) {
  for (let k = 0, s = w; s > 0.4; k++, s -= step * 1.3)
    B.box(key, x, y + k * step, z, s, step, s)
}

const WALLS = [
  'plaster',
  'plaster',
  'stoneLight',
  'plasterRose',
  'brick',
  'plasterGrey',
  'stone',
  'cloth',
  'sand',
]
const ROOFS = [
  'roofRed',
  'roofRed',
  'roofBrown',
  'roofBrown',
  'roofSlate',
  'roofSlate',
]
const SHUTTERS = ['timber', 'blueWood', 'greenWood', 'plank', 'red']

/* face : 0=+z 1=-z 2=+x 3=-x (côté rue). kind : voir KINDS. */
export function house(
  B: Builder,
  x: number,
  z: number,
  w: number,
  d: number,
  face: number,
  seed: number,
  detail: boolean,
  kind?: string,
) {
  const r = draws(seed)
  kind ??= r.pick([
    'timber',
    'timber',
    'timber',
    'jetty',
    'jetty',
    'stone',
    'turret',
    'cottage',
    'tall',
    'inn',
    'burnt',
  ])
  const alongX = face < 2,
    W = alongX ? w : d,
    D = alongX ? d : w,
    sign = face % 2 === 0 ? 1 : -1
  /* place(u le long de la façade, v hauteur, profondeur hors mur) */
  const put = (
    key: string,
    u: number,
    v: number,
    bw: number,
    bh: number,
    out: number,
    t: number,
    back = false,
  ) => {
    const off = (D / 2 + out) * sign * (back ? -1 : 1)
    if (alongX) B.box(key, x + u, v, z + off, bw, bh, t)
    else B.box(key, x + off, v, z + u, t, bh, bw)
  }
  const at = (u: number, out: number): [number, number] =>
    alongX
      ? [x + u, z + (D / 2 + out) * sign]
      : [x + (D / 2 + out) * sign, z + u]
  if (kind === 'burnt') {
    B.box('stoneDark', x, 0, z, w + 0.3, 1, d + 0.3)
    for (let u = -W / 2 + 0.6; u < W / 2; u += 1.2)
      for (const back of [false, true])
        put(
          r() < 0.5 ? 'char' : 'stoneDark',
          u,
          1,
          1.2,
          r.range(0.6, 6.5),
          -0.3,
          0.6,
          back,
        )
    for (let i = 0; i < 26; i++)
      B.box(
        r.pick(['char', 'stoneDark', 'brick', 'timber']),
        x + r.range(-w / 2 - 1, w / 2 + 1),
        0.2,
        z + r.range(-d / 2 - 1, d / 2 + 1),
        r.range(0.4, 1.6),
        r.range(0.3, 1.1),
        r.range(0.4, 1.6),
      )
    for (const e of [-1, 1])
      B.box('char', x + e * w * 0.3, 1, z, 0.4, r.range(4, 8), 0.4)
    if (r() < 0.4) {
      B.box('ember', x, 1, z, 1.4, 0.3, 1.4)
      B.glow(x, 2, z, 7)
      B.pool(x, 0.2, z, 14)
    }
    return
  }
  const floors =
      kind === 'cottage' ? 1 : kind === 'tall' ? r.int(4, 5) : r.int(2, 3),
    fh = 3.2,
    H = floors * fh
  const wall =
    kind === 'stone'
      ? r.pick(['stoneLight', 'stone', 'sand'])
      : kind === 'timber' || kind === 'jetty' || kind === 'inn'
        ? r.pick(['plaster', 'cloth', 'plasterRose', 'plaster'])
        : r.pick(WALLS)
  const roof = kind === 'cottage' ? 'thatch' : r.pick(ROOFS),
    shutter = r.pick(SHUTTERS)
  B.box('stoneDark', x, 0, z, w + 0.3, 1, d + 0.3)
  const jet = kind === 'jetty' || kind === 'inn' ? 0.6 : 0
  if (jet) {
    B.box('stoneLight', x, 1, z, w, fh - 1, d)
    B.box(
      wall,
      x,
      fh,
      z,
      w + (alongX ? 0 : jet * 2),
      H - fh,
      d + (alongX ? jet * 2 : 0),
    )
  } else B.box(wall, x, 1, z, w, H - 1, d)
  const beams = detail && kind !== 'stone' && kind !== 'turret'
  for (const back of [false, true]) {
    const out = jet ? jet : 0
    for (let f = 1; f < floors && beams; f++)
      put('timber', 0, f * fh, W + 0.2, 0.35, out + 0.02, 0.25, back)
    if (beams)
      for (let u = -W / 2 + 0.15; u <= W / 2; u += (W - 0.3) / 3)
        put(
          'timber',
          u,
          jet ? fh : 1,
          0.3,
          H - (jet ? fh : 1),
          out + 0.03,
          0.2,
          back,
        )
    if (beams)
      for (const e of [-1, 1])
        for (let k = 0; k < 5; k++)
          put(
            'timber',
            e * (W / 2 - 0.5 - k * 0.32),
            H - fh + 0.3 + k * 0.5,
            0.32,
            0.55,
            out + 0.04,
            0.16,
            back,
          ) /* écharpes */
    if (jet && detail)
      for (let u = -W / 2 + 0.3; u <= W / 2; u += 1.5)
        put('timber', u, fh - 0.45, 0.35, 0.45, jet - 0.2, 0.8, back)
  }
  const cols = Math.max(2, Math.floor(W / 3)),
    boarded = r() < 0.18
  for (const back of [false, true])
    for (let f = 0; f < floors; f++)
      for (let c = 0; c < cols; c++) {
        const u = -W / 2 + (W / cols) * (c + 0.5),
          out = jet && f > 0 ? jet : 0
        if (f === 0 && c === Math.floor(cols / 2) && !back) {
          put('plank', u, 0, 1.5, 2.5, 0.08, 0.2)
          if (detail) {
            put('timber', u, 2.5, 2, 0.3, 0.12, 0.3)
            put('stoneLight', u, 0, 2, 0.35, 0.5, 0.8)
            put('lamp', u + 1.2, 2, 0.3, 0.45, 0.3, 0.3)
            if (boarded) {
              put('blood', u, 1.6, 0.9, 0.18, 0.2, 0.05)
              put('blood', u, 1.2, 0.18, 0.9, 0.2, 0.05)
            }
          }
          continue
        }
        const lit = !boarded && r() < 0.3
        put(
          lit ? 'winLit' : 'winDark',
          u,
          f * fh + 1.1,
          1.2,
          1.4,
          out + 0.02,
          0.1,
          back,
        )
        if (!detail) continue
        put('timber', u, f * fh + 0.9, 1.6, 0.2, out + 0.12, 0.3, back)
        put('timber', u, f * fh + 2.5, 1.5, 0.2, out + 0.08, 0.2, back)
        put('timber', u, f * fh + 1.1, 0.12, 1.4, out + 0.08, 0.1, back)
        if (boarded) {
          put('plank', u, f * fh + 1.4, 1.6, 0.25, out + 0.16, 0.1, back)
          put('plank', u, f * fh + 2, 1.6, 0.25, out + 0.16, 0.1, back)
        } else if (kind !== 'tall' && r() < 0.6)
          for (const e of [-1, 1])
            put(
              shutter,
              u + e * 0.95,
              f * fh + 1.1,
              0.55,
              1.4,
              out + 0.08,
              0.14,
              back,
            )
        if (f > 0 && r() < 0.18) {
          put('plank', u, f * fh + 0.55, 1.6, 0.35, out + 0.35, 0.4, back)
          for (let k = -0.55; k <= 0.55; k += 0.37)
            put(
              r.pick(['moss', 'red', 'gold', 'moss']),
              u + k,
              f * fh + 0.9,
              0.28,
              0.28,
              out + 0.35,
              0.28,
              back,
            )
        }
      }
  let top = 0
  if (kind === 'stone') {
    crenels(B, wall, x, H, z, w, d, 1)
    top = 1.6
  } else
    top = gable(
      B,
      roof,
      wall,
      x,
      H,
      z,
      w + (alongX ? 0 : jet * 2),
      d + (alongX ? jet * 2 : 0),
      r() < 0.7 ? (alongX ? 'x' : 'z') : alongX ? 'z' : 'x',
      detail ? (kind === 'tall' ? 0.55 : 0.7) : 1.4,
    )
  if (kind === 'turret') {
    const [tx, tz] = at(r() < 0.5 ? W / 2 - 1 : -W / 2 + 1, 0.6)
    B.box('stoneLight', tx, 0, tz, 3, H + 3, 3)
    B.box('stoneLight', tx, 0, tz, 3.6, H + 3, 1.8)
    B.box('stoneLight', tx, 0, tz, 1.8, H + 3, 3.6)
    B.box('stone', tx, H + 3, tz, 4.2, 0.6, 4.2)
    pyramid(B, roof === 'thatch' ? 'roofSlate' : roof, tx, H + 3.6, tz, 4, 0.9)
    B.box('winLit', tx, H + 0.6, tz + 1.85, 0.6, 1.3, 0.15)
  }
  if (kind === 'inn') {
    put('timber', 0, 2.9, 0.2, 0.2, 1.4, 2)
    put('plank', 0, 1.7, 0.2, 1.1, 2, 1.3)
    put('gold', 0, 2.1, 0.24, 0.4, 2, 0.5)
    for (let u = -W / 2 + 1; u < W / 2 - 0.5; u += 1.3)
      if (Math.abs(u) > 1.4) {
        const [bx, bz] = at(u, 1.2)
        barrel(B, bx, bz)
      }
  }
  if (detail && r() < 0.75) {
    const cx = x + r.range(-w / 4, w / 4),
      cz = z + r.range(-d / 4, d / 4)
    B.box('brick', cx, H, cz, 0.9, top + 0.8, 0.9)
    B.box('black', cx, H + top + 0.8, cz, 1.1, 0.25, 1.1)
    if (r() < 0.15)
      for (let i = 0; i < 6; i++)
        B.box(
          'smoke',
          cx - i * 0.5,
          H + top + 1.4 + i * 1.1,
          cz,
          0.8 + i * 0.25,
          0.9,
          0.8 + i * 0.25,
        )
  }
  if (detail && r() < 0.22) {
    const [bx, bz] = at(r.range(-W / 3, W / 3), jet + 0.25)
    B.box(
      'banner',
      bx,
      H - fh - 1.5,
      bz,
      alongX ? 1.4 : 0.15,
      3.6,
      alongX ? 0.15 : 1.4,
    )
  }
}
export function barrel(B: Builder, x: number, z: number, y = 0) {
  B.box('plank', x, y, z, 0.9, 1.2, 0.7)
  B.box('plank', x, y, z, 0.7, 1.2, 0.9)
  for (const v of [0.15, 0.95]) {
    B.box('metal', x, y + v, z, 0.96, 0.12, 0.76)
    B.box('metal', x, y + v, z, 0.76, 0.12, 0.96)
  }
}

export function tower(
  B: Builder,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  { roof = 'cone', key = 'stone', banners = false, fl = true } = {},
) {
  B.box('stoneDark', x, y, z, w + 1.4, 3, w + 1.4)
  B.box(key, x, y, z, w, h, w)
  for (let v = 8; v < h - 3; v += 6) {
    B.box('winLit', x - w / 6, y + v, z + w / 2, 0.8, 1.8, 0.15)
    B.box(v % 12 ? 'winLit' : 'winDark', x + w / 2, y + v, z, 0.15, 1.8, 0.8)
    B.box('winDark', x - w / 2, y + v, z, 0.15, 1.8, 0.8)
  }
  B.box('stoneDark', x, y + h - 2, z, w + 1.2, 0.8, w + 1.2)
  crenels(B, key, x, y + h, z, w + 1, w + 1)
  if (roof === 'cone') {
    pyramid(B, 'roofSlate', x, y + h + 1, z, w - 0.5)
    if (fl) flag(B, x, y + h + 1 + w * 0.7, z, w / 9)
  } else if (fl) flag(B, x, y + h + 1, z, w / 9)
  if (banners) hangBanner(B, x, y + h - 17, z + w / 2 + 0.25, w * 0.42, 13)
}

export function castle(B: Builder, y: number) {
  const Z = -290
  const wall = (x: number, z: number, w: number, d: number, h: number) => {
    B.box('stoneDark', x, y, z, w + 1, 3, d + 1)
    B.box('stoneLight', x, y, z, w, h, d)
    crenels(B, 'stoneLight', x, y + h, z, w, d, 2)
  }
  /* enceinte */
  wall(-62, Z + 76, 100, 8, 16)
  wall(62, Z + 76, 100, 8, 16)
  wall(0, Z - 76, 230, 8, 16)
  wall(-116, Z, 8, 150, 16)
  wall(116, Z, 8, 150, 16)
  for (const [x, z] of [
    [-116, Z + 76],
    [116, Z + 76],
    [-116, Z - 76],
    [116, Z - 76],
  ])
    tower(B, x, y, z, 17, 30, { key: 'stoneLight' })
  for (const x of [-64, 64])
    tower(B, x, y, Z + 76, 13, 26, { key: 'stoneLight' })
  /* porte */
  for (const e of [-1, 1])
    tower(B, e * 14, y, Z + 78, 12, 30, { banners: true, key: 'stoneLight' })
  B.box('stone', 0, y + 12, Z + 78, 16, 10, 9)
  crenels(B, 'stone', 0, y + 22, Z + 78, 16, 9, 2)
  B.box('black', 0, y, Z + 75, 15, 12, 2)
  for (let i = -6; i <= 6; i += 2) B.box('metal', i, y + 4, Z + 81, 0.4, 8, 0.4)
  /* donjon */
  B.box('stoneLight', 0, y, Z - 18, 100, 34, 48)
  crenels(B, 'stoneLight', 0, y + 34, Z - 18, 100, 48, 2.4)
  B.box('stoneLight', 0, y + 34, Z - 24, 56, 18, 30)
  crenels(B, 'stoneLight', 0, y + 52, Z - 24, 56, 30, 2.4)
  for (let v = 10; v < 48; v += 9)
    for (let i = -44; i <= 44; i += 8) {
      if (v > 30 && Math.abs(i) > 24) continue
      const zz = v > 34 ? Z - 9 : Z + 6
      B.box((i + v) % 3 ? 'winLit' : 'winDark', i, y + v, zz, 1.6, 3.2, 0.3)
      B.box('stoneDark', i, y + v + 3.2, zz, 2.4, 0.5, 0.8)
    }
  for (const [x, z, w, h] of [
    [-52, Z + 4, 16, 52],
    [52, Z + 4, 16, 52],
    [-52, Z - 42, 14, 46],
    [52, Z - 42, 14, 46],
    [-28, Z - 24, 12, 66],
    [28, Z - 24, 12, 66],
    [0, Z - 34, 18, 82],
  ])
    tower(B, x, y, z, w, h, { key: 'stoneLight' })
  for (const x of [-32, 32]) hangBanner(B, x, y + 8, Z + 6.4, 9, 23)
}

export function lion(batch: Builder, x: number, z: number, k0 = 1) {
  /* de profil, tête vers l'ouest */
  const B = {
    box: (
      key: string,
      a: number,
      b: number,
      c: number,
      w: number,
      h: number,
      d: number,
    ) =>
      batch.box(
        key,
        x - (c - z) * k0,
        b * k0,
        z + (a - x) * k0,
        d * k0,
        h * k0,
        w * k0,
      ),
  }
  for (const [s, y, h] of [
    [17, 0, 0.6],
    [14, 0.6, 0.6],
    [9, 1.2, 1],
    [7, 2.2, 4],
    [8.4, 6.2, 0.7],
  ])
    B.box('stoneLight', x, y, z, s, h, s * 0.85)
  const k = 'sand',
    y = 6.9
  B.box(k, x, y + 2, z - 0.6, 3, 2.6, 4.2)
  B.box(k, x, y + 2.4, z - 2.6, 3.4, 2.6, 1.8) /* corps, croupe */
  for (const e of [-1.1, 1.1]) {
    B.box(k, x + e, y, z + 1.3, 0.9, 3, 1)
    B.box(k, x + e, y, z + 1.7, 1, 0.5, 1.2)
    B.box(k, x + e * 1.25, y, z - 2.5, 1.1, 3, 1.3)
    B.box(k, x + e * 1.25, y, z - 1.8, 1.1, 0.6, 1.2)
  }
  B.box('gold', x, y + 3, z + 1.4, 3.8, 3.4, 1.8)
  B.box('gold', x, y + 6.2, z + 1.4, 3, 0.8, 1.6)
  B.box('gold', x, y + 2.4, z + 1.7, 2.6, 1, 1.4) /* crinière */
  B.box(k, x, y + 3.9, z + 2.6, 2.4, 2.2, 1.2)
  B.box(k, x, y + 3.9, z + 3.4, 1.4, 1.1, 0.7)
  B.box('timber', x, y + 4.7, z + 3.8, 0.6, 0.35, 0.2)
  for (const e of [-0.6, 0.6])
    B.box('black', x + e, y + 5.3, z + 3.22, 0.3, 0.3, 0.1)
  for (const e of [-1.3, 1.3]) B.box(k, x + e, y + 6.4, z + 1.8, 0.7, 0.8, 0.6)
  B.box(k, x, y + 2.6, z - 4, 0.45, 0.45, 1.6)
  B.box(k, x, y + 2.6, z - 4.8, 0.45, 2.4, 0.45)
  B.box('gold', x, y + 5, z - 4.8, 0.8, 0.9, 0.8)
}

/* roue en disque voxel : pneu plein, jante, moyeu. side = sens du flanc */
type Put = (
  key: string,
  a: number,
  v: number,
  c: number,
  l: number,
  h: number,
  w: number,
) => void

function wheel(b: Put, a: number, c: number, side: number) {
  for (const [l, h] of [
    [1.7, 0.9],
    [0.9, 1.7],
    [1.42, 1.42],
  ])
    b('black', a, 0.85 - h / 2, c, l, h, 0.7)
  for (const [l, h] of [
    [0.9, 0.5],
    [0.5, 0.9],
  ])
    b('olive', a, 0.85 - h / 2, c + side * 0.37, l, h, 0.08)
  b('metal', a, 0.7, c + side * 0.45, 0.3, 0.3, 0.12)
  for (const [u, v] of [
    [0.28, 0],
    [-0.28, 0],
    [0, 0.28],
    [0, -0.28],
  ])
    b('black', a + u, 0.8 + v, c + side * 0.42, 0.1, 0.1, 0.1)
}
export function truck(B: Builder, x: number, z: number, axis = 'x', y = 0) {
  const b: Put = (k, a, v, c, l, h, w) => {
    if (axis === 'x') B.box(k, x + a, y + v, z + c, l, h, w)
    else B.box(k, x + c, y + v, z + a, w, h, l)
  }
  b('black', -0.2, 0.75, 0, 8, 0.55, 2.2)
  for (const a of [-2.9, -1.1, 2.9]) b('metal', a, 0.7, 0, 0.3, 0.3, 2.4)
  /* cabine */
  b('olive', 2.5, 1.3, 0, 2.3, 1.2, 2.9)
  b('olive', 2.35, 2.5, 0, 1.9, 1.3, 2.7)
  b('olive', 2.3, 3.8, 0, 2, 0.2, 2.9)
  b('winDark', 3.32, 2.6, 0, 0.08, 0.9, 2.3)
  b('olive', 3.38, 2.6, 0, 0.06, 0.9, 0.14)
  for (const s of [-1, 1]) {
    b('winDark', 2.5, 2.6, s * 1.37, 1.2, 0.85, 0.06)
    b('metal', 2.2, 2.1, s * 1.47, 0.35, 0.12, 0.06)
    b('black', 3.4, 2.7, s * 1.65, 0.15, 0.7, 0.3)
    b('black', 3.4, 2.6, s * 1.45, 0.1, 0.1, 0.4)
    b('emblem', 2.2, 1.5, s * 1.49, 1.05, 0.9, 0.04)
    b('metal', 2.5, 0.95, s * 1.45, 1, 0.12, 0.35)
  }
  /* capot, calandre, pare-chocs, phares */
  b('olive', 4.05, 1.3, 0, 0.9, 1, 2.4)
  b('black', 4.52, 1.45, 0, 0.08, 0.8, 1.3)
  for (let i = -0.5; i <= 0.5; i += 0.25)
    b('metal', 4.58, 1.45, i, 0.05, 0.8, 0.08)
  b('metal', 4.7, 0.9, 0, 0.35, 0.45, 3.1)
  for (const s of [-0.9, 0.9]) {
    b('metal', 4.55, 1.6, s, 0.1, 0.55, 0.55)
    b('lamp', 4.62, 1.7, s, 0.06, 0.35, 0.35)
  }
  /* ailes au-dessus des roues */
  for (const s of [-1.45, 1.45]) {
    b('olive', 3, 1.75, s, 2.1, 0.22, 0.75)
    b('olive', 4.1, 1.45, s, 0.22, 0.35, 0.75)
    b('black', -2, 1.62, s, 3.9, 0.18, 0.75)
  }
  /* benne et bâche à arceaux */
  b('olive', -1.6, 1.8, 0, 4.9, 0.25, 3)
  for (const s of [-1.45, 1.45]) {
    b('olive', -1.6, 2.05, s, 4.9, 0.75, 0.14)
    for (let a = -3.9; a <= 0.7; a += 1.15)
      b('metal', a, 2.05, s * 1.04, 0.14, 0.8, 0.06)
  }
  b('olive', -4, 2.05, 0, 0.14, 0.75, 2.9)
  b('ragGreen', -1.6, 2.8, 0, 4.7, 1, 2.85)
  b('ragGreen', -1.6, 3.8, 0, 4.7, 0.3, 2.3)
  b('ragGreen', -1.6, 4.1, 0, 4.7, 0.2, 1.4)
  for (let a = -3.7; a <= 0.5; a += 1.4) {
    for (const s of [-1.45, 1.45]) b('moss', a, 2.8, s, 0.16, 1, 0.06)
    b('moss', a, 4.3, 0, 0.16, 0.06, 1.45)
  }
  b('black', -4.02, 2.8, 0, 0.06, 1, 1.8)
  b('lamp', -4.1, 1.7, 1.2, 0.06, 0.2, 0.3)
  b('flag', -4.1, 1.7, -1.2, 0.06, 0.2, 0.3)
  /* réservoir, jerricans, échappement, roue de secours */
  b('metal', 0.9, 0.75, 1.3, 1.3, 0.8, 0.55)
  b('olive', 0.9, 0.85, -1.4, 0.5, 0.8, 0.3)
  b('flag', 0.35, 0.85, -1.4, 0.45, 0.8, 0.3)
  b('metal', 1.25, 1.3, -1.2, 0.25, 3, 0.25)
  b('black', 1.25, 4.3, -1.2, 0.35, 0.3, 0.35)
  b('black', 1.05, 2.1, 0.5, 0.45, 1.3, 1.3)
  b('metal', 1.32, 2.5, 0.5, 0.1, 0.45, 0.45)
  for (const a of [-2.9, -1.1, 2.9])
    for (const s of [-1, 1]) wheel(b, a, s * 1.35, s)
}
export function sandbags(
  B: Builder,
  x: number,
  z: number,
  n: number,
  axis = 'x',
  y = 0,
) {
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < n - (row % 2); i++) {
      const u = (i - n / 2) * 1.25 + (row % 2) * 0.62
      if (axis === 'x')
        B.box('sand', x + u, y + row * 0.45, z, 1.2, 0.43, 0.8, 4)
      else B.box('sand', x, y + row * 0.45, z + u, 0.8, 0.43, 1.2, 4)
    }
}
export function crate(
  B: Builder,
  x: number,
  z: number,
  s = 1.3,
  y = 0,
  key = 'plank',
) {
  B.box(key, x, y, z, s, s, s, s)
  for (const v of [0, s - 0.15])
    B.box('timber', x, y + v, z, s + 0.08, 0.15, s + 0.08)
}
export function barrier(B: Builder, x: number, z: number, axis = 'x') {
  if (axis === 'x') {
    B.box('stoneLight', x, 0, z, 3, 0.5, 0.9)
    B.box('hazard', x, 0.5, z, 2.8, 0.7, 0.4, 0.7)
  } else {
    B.box('stoneLight', x, 0, z, 0.9, 0.5, 3)
    B.box('hazard', x, 0.5, z, 0.4, 0.7, 2.8, 0.7)
  }
}
export function fence(
  B: Builder,
  x: number,
  z: number,
  len: number,
  axis = 'x',
) {
  for (let u = -len / 2; u <= len / 2; u += 0.6)
    if (axis === 'x') B.box('metal', x + u, 0, z, 0.12, 2.4, 0.12)
    else B.box('metal', x, 0, z + u, 0.12, 2.4, 0.12)
  for (const v of [0.4, 2])
    if (axis === 'x') B.box('metal', x, v, z, len, 0.15, 0.15)
    else B.box('metal', x, v, z, 0.15, 0.15, len)
}
export function watchtower(B: Builder, x: number, z: number) {
  for (const [a, c] of [
    [-2.5, -2.5],
    [2.5, -2.5],
    [-2.5, 2.5],
    [2.5, 2.5],
  ])
    B.box('timber', x + a, 0, z + c, 0.6, 9, 0.6)
  for (const v of [3, 6]) {
    B.box('timber', x, v, z + 2.5, 5, 0.3, 0.3)
    B.box('timber', x + 2.5, v, z, 0.3, 0.3, 5)
    B.box('timber', x - 2.5, v, z, 0.3, 0.3, 5)
  }
  B.box('plank', x, 9, z, 7, 0.5, 7)
  for (const [a, c, w, d] of [
    [0, 3.3, 7, 0.3],
    [0, -3.3, 7, 0.3],
    [3.3, 0, 0.3, 7],
    [-3.3, 0, 0.3, 7],
  ])
    B.box('plank', x + a, 9.5, z + c, w, 1.2, d)
  for (const a of [-2.8, 2.8]) {
    B.box('timber', x + a, 9.5, z - 2.8, 0.3, 3, 0.3)
    B.box('timber', x + a, 9.5, z + 2.8, 0.3, 3, 0.3)
  }
  B.box('roofBrown', x, 12.5, z, 8, 0.6, 8)
  B.box('roofBrown', x, 13.1, z, 5, 0.6, 5)
  for (const a of [-2.5, 2.5]) {
    B.box('flood', x + a, 11.3, z + 3.6, 1.3, 0.9, 0.4)
    B.glow(x + a, 11.7, z + 4.2, 9)
  }
  B.pool(x, 0.13, z + 12, 26)
}
export function cannon(B: Builder, x: number, y: number, z: number) {
  B.box('olive', x, y, z, 3.2, 0.7, 3)
  B.box('olive', x, y + 0.7, z, 2.2, 1, 2)
  B.box('metal', x - 2.6, y + 1.1, z, 3.4, 0.45, 0.45)
  B.box('metal', x - 4.2, y + 1.05, z, 0.5, 0.55, 0.55)
  for (const c of [-1.3, 1.3]) B.box('black', x, y, z + c, 1.4, 1.4, 0.4)
}

export function cathedral(B: Builder, x: number, z: number) {
  const k = 'stoneLight'
  B.box('stoneDark', x, 0, z, 34, 1.5, 62)
  B.box(k, x, 1.5, z, 28, 22, 56)
  gable(B, 'roofSlate', k, x, 23.5, z, 28, 56, 'z', 1.3)
  B.box(k, x, 1.5, z - 8, 46, 18, 14)
  gable(B, 'roofSlate', k, x, 19.5, z - 8, 46, 14, 'x', 1.2)
  const f = z + 28
  for (const e of [-1, 1]) {
    B.box(k, x + e * 14, 1.5, f, 10, 40, 10)
    B.box('stone', x + e * 14, 26, f, 11, 0.8, 11)
    B.box('stone', x + e * 14, 41.5, f, 11.4, 1, 11.4)
    pyramid(B, 'roofSlate', x + e * 14, 42.5, f, 10, 1.8)
    B.box('gold', x + e * 14, 56, f, 0.4, 3, 0.4)
    B.box('gold', x + e * 14, 57.6, f, 1.6, 0.4, 0.4)
    for (const v of [10, 20, 31]) {
      B.box('winLit', x + e * 14, v, f + 5.05, 2.2, 5, 0.2)
      B.box(k, x + e * 14, v + 5, f + 5.1, 3, 0.7, 0.4)
    }
    for (const c of [-4.8, 4.8])
      B.box('stone', x + e * 14 + c, 1.5, f + 5, 1.2, 30, 1.4)
  }
  B.box(k, x, 23.5, f, 18, 8, 1.2)
  B.box(k, x, 31.5, f, 10, 4, 1.2)
  B.box(k, x, 35.5, f, 4, 3, 1.2)
  B.box('gold', x, 38.5, f, 0.4, 3, 0.4)
  B.box('gold', x, 40, f, 1.8, 0.4, 0.4)
  B.box('rose', x, 17, f + 0.75, 11, 11, 0.1)
  B.glow(x, 22.5, f + 2, 16)
  B.box('stone', x, 1.5, f + 0.5, 9, 10, 1)
  B.box('winLit', x, 1.5, f + 1.05, 5, 6.5, 0.1)
  B.box('plank', x - 1.3, 1.5, f + 1.2, 2.3, 6, 0.1)
  B.box('plank', x + 1.3, 1.5, f + 1.2, 2.3, 6, 0.1)
  for (let i = 0; i < 3; i++)
    B.box(k, x, 0, f + 6 + i * 1.2, 16 - i * 2, 1.5 - i * 0.5, 1.2)
  for (const e of [-1, 1])
    for (let c = -20; c <= 16; c += 9) {
      B.box('stone', x + e * 15.5, 1.5, z + c, 2, 16, 2)
      B.box('winLit', x + e * 14.05, 8, z + c + 4.5, 0.2, 8, 2)
    }
}

export function townHall(B: Builder, x: number, z: number) {
  B.box('stoneDark', x, 0, z, 46, 1.6, 26)
  B.box('stoneLight', x, 1.6, z, 42, 14, 20)
  gable(B, 'roofRed', 'stoneLight', x, 15.6, z, 42, 20, 'x', 1)
  for (let i = -17.5; i <= 17.5; i += 5) {
    B.box('white', x + i, 1.6, z + 12, 1.2, 10, 1.2)
    for (const v of [4, 9])
      B.box('winLit', x + i + 2.5, v, z + 10.05, 1.6, 2.6, 0.2)
  }
  B.box('stone', x, 11.6, z + 11, 40, 1.4, 4)
  tower(B, x, 15, z - 3, 8, 16, { key: 'stoneLight' })
  B.box('white', x, 25, z + 1.2, 3.6, 3.6, 0.3)
  B.box('black', x, 26.8, z + 1.4, 0.25, 1.5, 0.1)
  B.box('black', x + 0.6, 26.7, z + 1.4, 1.2, 0.25, 0.1)
  for (const e of [-13, 13]) hangBanner(B, x + e, 4, z + 13, 3, 7)
}

export function stall(B: Builder, x: number, z: number, aw: string) {
  for (const [a, c] of [
    [-2.4, -1.6],
    [2.4, -1.6],
    [-2.4, 1.6],
    [2.4, 1.6],
  ])
    B.box('timber', x + a, 0, z + c, 0.25, 3.2, 0.25)
  B.box('plank', x, 0, z + 1.3, 4.8, 1.1, 0.9)
  for (let i = 0; i < 4; i++)
    B.box(aw, x, 3.7 - i * 0.22, z - 1.5 + i * 1.15, 5.6, 0.25, 1.25, 2.4)
  for (let i = -2; i <= 2; i++)
    B.box(i % 2 ? 'red' : 'gold', x + i * 0.85, 1.1, z + 1.3, 0.6, 0.35, 0.5)
  crate(B, x - 1.4, z - 0.8, 1.2)
  crate(B, x + 1.6, z - 0.4, 0.9)
  B.box('lamp', x, 2.6, z + 1.7, 0.35, 0.5, 0.35)
  B.glow(x, 2.9, z + 1.7, 2.5)
  B.pool(x, 0.13, z + 2, 9)
}

export function factory(B: Builder, x: number, z: number) {
  B.box('brick', x, 0, z, 60, 14, 34)
  for (let i = -22; i <= 22; i += 11) {
    gable(B, 'roofSlate', 'brick', x + i, 14, z, 11, 34, 'z', 1.1)
    B.box('winLit', x + i, 5, z + 17.05, 6, 5, 0.2)
    B.box('metal', x + i, 5, z + 17.2, 0.3, 5, 0.1)
    B.box('metal', x + i, 7.4, z + 17.2, 6, 0.3, 0.1)
  }
  for (const i of [-24, -12]) {
    B.box('brick', x + i, 0, z - 24, 5, 38, 5)
    B.box('black', x + i, 38, z - 24, 6, 1.5, 6)
  }
}
export function station(B: Builder, x: number, z: number) {
  B.box('stoneLight', x, 0, z, 70, 10, 16)
  gable(B, 'roofRed', 'stoneLight', x, 10, z, 70, 16, 'x', 1)
  tower(B, x, 0, z, 11, 22, { key: 'stoneLight', fl: false })
  for (let i = -31; i <= 31; i += 6)
    if (Math.abs(i) > 6) B.box('winLit', x + i, 2, z + 8.05, 2.6, 5, 0.2)
  B.box('stone', x, 0, z + 16, 90, 1, 10)
  for (const c of [23, 26]) B.box('metal', x, 0.1, z + c, 300, 0.2, 0.25)
  for (let i = -148; i < 150; i += 2.5)
    B.box('timber', x + i, 0, z + 24.5, 0.8, 0.12, 5)
  for (let i = 0; i < 3; i++) {
    const cx = x - 20 + i * 17
    B.box(i ? 'red' : 'black', cx, 1, z + 24.5, 15, 3.6, 3.4)
    B.box('black', cx, 4.6, z + 24.5, 14, 0.5, 2.8)
    B.box('winLit', cx, 2.6, z + 26.22, 12, 1.2, 0.1)
  }
}
