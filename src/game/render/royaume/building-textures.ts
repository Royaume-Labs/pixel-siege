/*
 * The skins of the buildings, in the manner of the weapons: flat steps of one
 * hue, a lit edge above, a dark one below, blue-greys, gold. 16 texels a metre.
 * Those a model tints (metal sheets, cloth, plaster) are painted near white.
 */
import * as THREE from "three"
import { hash } from "@/game/world/royaume/noise"
import { crisp, masonry, mix, painter, shade, slab, speckled, step, texture, wrap, type Paint, type Rgb } from "@/game/render/royaume/textures"

/** Wide sheets with rivets, the way a receiver is drawn: light rim, dark rim, few steps between. */
const sheets =
  (base: Rgb, w: number, h: number, rivets: boolean): Paint =>
  (x, y) => {
    const [ix, iy] = [x % w, y % h]
    const [cx, cy] = [
      Math.floor(x / w),
      Math.floor(y / h),
    ]
    if (ix === 0 || iy === h - 1) return [shade(base, 0.52), 0]
    if (iy === 0 || ix === 1) return [shade(base, 1.14), 0.9]
    if (iy === h - 2 || ix === w - 1) return [shade(base, 0.76), 0.6]
    const rivet = rivets && (ix === 3 || ix === w - 3) && (iy === 2 || iy === h - 4)
    if (rivet) return [shade(base, 1.24), 1]
    const n = step(wrap(x, y, 32, 201) * 0.4 + wrap(x, y, 64, 202) * 0.6, 4)
    const run = hash(x, cy + 90) > 0.9 && iy < h * 0.6 ? 0.9 : 1

    return [shade(base, (0.9 + n * 0.14) * (0.94 + hash(cx, cy + 210) * 0.1) * run), 0.8]
  }

/** Cast concrete: shuttering lines, tie holes, stains that run down. */
const cast =
  (base: Rgb, dark: Rgb): Paint =>
  (x, y) => {
    const [ix, iy] = [x % 32, y % 32]
    if (iy === 31 || ix === 0) return [shade(base, 0.7), 0.1]
    const lit = iy === 0 || ix === 1 ? 1.08 : 1
    const n = step(wrap(x, y, 16, 221) * 0.5 + wrap(x, y, 64, 222) * 0.5, 5)
    const stain = step(Math.max(0, wrap(x * 2, Math.floor(y / 6), 32, 223) - 0.55) * 2, 3)
    const hole = (ix === 7 || ix === 24) && (iy === 8 || iy === 23)

    return [hole ? shade(dark, 0.7) : shade(mix(base, dark, stain * 0.7), lit * (0.9 + n * 0.18)), hole ? 0 : 0.7]
  }

/** Slates in staggered rows, each with its lit lip. */
const slates: Paint = (x, y) => {
  const row = Math.floor(y / 8)
  const sx = (x + (row % 2) * 4) % 128
  const col = Math.floor(sx / 8)
  const [ix, iy] = [sx % 8, y % 8]
  const tone = 0.84 + step(hash(col, row + 240), 4) * 0.34
  const base: Rgb = hash(col + 9, row) > 0.86 ? [74, 66, 78] : [62, 68, 86]
  if (iy === 7) return [shade(base, 0.42), 0]
  if (ix === 0) return [shade(base, 0.6), 0.2]

  return [shade(base, tone * (iy === 6 ? 1.3 : 1)), 0.5 + (iy / 8) * 0.5]
}

const planks =
  (base: Rgb, w: number): Paint =>
  (x, y) => {
    const p = Math.floor(x / w)
    const ix = x % w
    if (ix === 0) return [shade(base, 0.4), 0]
    const grain = step(wrap(x * 4, y, 32, p + 250), 4)
    const butt = (y + p * 37) % 64 === 0

    return [shade(base, (butt ? 0.55 : 1) * (ix === 1 ? 1.16 : ix === w - 1 ? 0.78 : 0.9 + grain * 0.2) * (0.9 + hash(p, 251) * 0.16)), 0.8]
  }

const weave: Paint = (x, y) => [shade([224, 220, 214], ((x + y) % 2 ? 0.95 : 1) * (0.88 + step(wrap(x, y, 16, 261), 5) * 0.14)), 0.5]
const stripes: Paint = (x, y) => {
  const red = Math.floor(x / 8) % 2 === 0
  const edge = x % 8 === 0 ? 0.82 : x % 8 === 1 ? 1.1 : 1

  return [shade(red ? [172, 34, 30] : [226, 204, 164], edge * (0.88 + step(wrap(x, y, 32, 262), 4) * 0.16)), 0.5]
}
const carpet: Paint = (x, y) => {
  // 4.4 m wide, laid from -2.2 to 2.2: the border falls where the texel does.
  const u = Math.abs(((x + 64) % 128) - 64)
  const gold = u === 32 || u === 33 || u === 29 || (u < 9 && Math.abs((y % 32) - 16) + u === 8)

  return [shade(gold ? [214, 160, 58] : [138, 22, 26], 0.88 + step(hash(x, y) * 0.5 + wrap(x, y, 32, 263) * 0.5, 4) * 0.2), 0.5]
}
const marble: Paint = (x, y) => {
  const dark = (Math.floor(x / 16) + Math.floor(y / 16)) % 2 === 0
  const [ix, iy] = [x % 16, y % 16]
  const vein = Math.abs(wrap(x, y, 16, 271) - 0.5) < 0.03 ? 1.16 : 1
  const rim = ix === 0 || iy === 15 ? 0.7 : ix === 1 || iy === 0 ? 1.1 : 1

  return [shade(dark ? [92, 84, 92] : [168, 156, 148], rim * vein * (0.94 + step(wrap(x, y, 32, 272), 4) * 0.1)), 0.6]
}
const panels: Paint = (x, y) => {
  const [ix, iy] = [x % 16, y % 16]

  return [ix === 0 || iy === 0 ? [150, 164, 186] : shade([26, 42, 92], 0.8 + step(((x + y) % 48) / 48, 4) * 0.5 + (ix === 1 ? 0.3 : 0)), 0.5]
}
const hazard: Paint = (x, y) => [shade(((x + y) >> 3) % 2 ? [214, 164, 38] : [38, 36, 40], 0.86 + step(hash(x, y), 3) * 0.18), 0.5]
const leaves: Paint = (x, y) => {
  const n = step(wrap(x, y, 32, 281) * 0.5 + hash(x >> 1, y >> 1) * 0.5, 4)

  return [mix([22, 38, 20], [78, 104, 44], n), n]
}
const bullion: Paint = (x, y) => {
  const n = step(wrap(x, y, 16, 291) * 0.6 + wrap(x, y, 64, 292) * 0.4, 4)

  return [mix([168, 106, 28], [250, 206, 96], n), 0.4 + n * 0.3]
}

const tiles: Paint = (x, y) => {
  const [ix, iy] = [x % 8, y % 8]
  if (ix === 0 || iy === 7) return [[112, 112, 110], 0]
  const old = hash(x >> 3, (y >> 3) + 320)

  return [
    shade(old > 0.94 ? [150, 140, 122] : [194, 200, 196], (ix === 1 || iy === 0 ? 1.1 : 0.94 + old * 0.08) * (0.95 + step(wrap(x, y, 16, 321), 4) * 0.07)),
    0.7,
  ]
}
const lino: Paint = (x, y) => {
  const dark = (Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0

  return [
    shade(
      dark ? [96, 108, 104] : [150, 150, 136],
      (x % 8 === 0 || y % 8 === 7 ? 0.82 : 1) * (0.88 + step(wrap(x, y, 32, 331) * 0.6 + hash(x, y) * 0.4, 4) * 0.18),
    ),
    0.5,
  ]
}
/** Faded stripes with a small crown between them, peeling here and there. */
const paper: Paint = (x, y) => {
  const [ix, iy] = [x % 16, (y + (Math.floor(x / 16) % 2) * 8) % 16]
  const crown = (iy === 6 && (ix === 5 || ix === 8 || ix === 11)) || (iy === 7 && ix > 4 && ix < 12) || (iy === 8 && ix > 5 && ix < 11)
  const peel = wrap(x, y, 8, 341) > 0.8

  return [
    shade(peel ? [150, 140, 124] : crown ? [170, 134, 84] : ix < 2 ? [134, 108, 88] : [166, 146, 120], 0.9 + step(wrap(x, y, 16, 342), 5) * 0.16),
    peel ? 0.2 : 0.5,
  ]
}
const rug: Paint = (x, y) => {
  const [ix, iy] = [
    Math.abs((x % 16) - 8),
    Math.abs((y % 16) - 8),
  ]
  const mark = ix + iy === 6 || ix + iy === 1

  return [shade(mark ? [150, 92, 48] : [104, 28, 30], 0.86 + step(hash(x, y) * 0.6 + wrap(x, y, 16, 351) * 0.4, 4) * 0.24), 0.5]
}

/** A canvas of `size` squared with a texel by texel pen, and the texture once painted. */
const canvas = (size: number) => {
  const { canvas, ctx } = painter(size, size)

  return {
    ctx,
    dot: (x: number, y: number, [r, g, b]: Rgb, k = 1) => {
      ctx.fillStyle = `rgb(${r * k},${g * k},${b * k})`
      ctx.fillRect(x, y, 1, 1)
    },
    done: () => crisp(canvas, { colours: true, anisotropy: 8 }),
  }
}

/** Sixteen windows: eight lit, with curtains, shelves and shadows, then eight dark. */
const windows = () => {
  const [face, glow] = [
    canvas(128),
    canvas(128),
  ]
  for (let k = 0; k < 16; k++) {
    const lit = k < 8
    const [ox, oy] = [(k % 4) * 32, Math.floor(k / 4) * 32]
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const bar = x < 2 || x > 29 || y < 2 || y > 29 || x === 15 || x === 16 || (k !== 1 && y === 11)
        let c: Rgb = lit
          ? mix([255, 196, 96], [196, 104, 38], step(y / 32 + (hash(x >> 1, y >> 1) - 0.5) * 0.12, 5))
          : mix([34, 42, 62], [16, 20, 32], step((x + y) / 64, 5))
        if (lit) {
          const curtain = k % 4 === 0 && (x < 9 || x > 22)
          const drawn = k === 6 && y < 22
          const shelf = k === 1 && (y % 10 === 9 || (y % 10 > 4 && hash(x >> 1, Math.floor(y / 10) + 7) > 0.45))
          // Somebody, or something, stands behind this one.
          const body = k === 3 && (Math.hypot(x - 20, y - 13) < 3.6 || (y > 16 && Math.abs(x - 20) < 5.5 - (y < 19 ? 19 - y : 0)))
          if (curtain) c = shade([188, 70, 40], x % 3 ? 1 : 0.76)
          if (drawn) c = shade([214, 150, 78], y % 3 ? 1 : 0.8)
          if (shelf) c = shade([120, 60, 26], 0.7 + hash(x >> 1, y >> 3) * 0.5)
          if (body) c = [58, 26, 16]
        } else {
          if ((x - y + 40) % 32 < 4) c = shade(c, 1.7)
          const plank = (k === 10 || k === 13) && ((y > 5 && y < 11) || (y > 17 && y < 23))
          const hole = (k === 9 || k === 14) && Math.abs(x - 21) + Math.abs(y - 20) < 5 + hash(x, y) * 4
          if (plank) c = shade([112, 80, 50], y === 6 || y === 18 ? 1.2 : 0.9 + hash(x >> 2, y) * 0.15)
          if (hole) c = [6, 6, 10]
        }
        const ink = bar && !(k === 10 || k === 13)
        face.dot(ox + x, oy + y, ink ? [46, 38, 36] : c)
        glow.dot(ox + x, oy + y, lit && !ink ? c : [0, 0, 0])
      }
    }
  }

  return {
    map: face.done(),
    emissiveMap: glow.done(),
  }
}

/** Stained glass: a tall lancet with its king, a rose, and plain amber quarries. */
const stained = () => {
  const [face, glow] = [
    canvas(128),
    canvas(128),
  ]
  const jewels: Rgb[] = [
    [216, 46, 38],
    [40, 82, 196],
    [240, 176, 56],
    [46, 140, 96],
    [138, 48, 150],
  ]
  const put = (x: number, y: number, c: Rgb | null) => {
    face.dot(x, y, c ?? [22, 18, 22])
    glow.dot(x, y, c ?? [0, 0, 0])
  }
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      if (x < 64) {
        const d = Math.abs(x - 31.5)
        const lead = x % 8 === 0 || y % 10 === 0 || Math.abs(d - 21) < 1
        let c: Rgb | null = lead ? null : shade(jewels[Math.floor(hash(x >> 3, Math.floor(y / 10) + 300) * 5)], 0.75 + hash(x, y) * 0.3)
        if (d < 20) {
          const [head, robe] = [Math.hypot(d, y - 48) < 8, y > 57 && y < 112 && d < 7 + (y - 57) * 0.2]
          const crowned = y > 33 && y < 41 && d < 8 && (y > 37 || Math.floor(d) % 5 < 2)
          const halo = Math.abs(Math.hypot(d, y - 46) - 14) < 1.6
          if (!lead) c = shade([54, 92, 190], 0.7 + hash(x >> 2, y >> 2) * 0.4)
          if (halo || crowned) c = [255, 208, 96]
          if (robe) c = d < 1.5 || Math.floor(d) === Math.floor(5 + (y - 57) * 0.2) ? [250, 190, 80] : shade([206, 40, 36], 0.8 + hash(x >> 1, y >> 2) * 0.3)
          if (head) c = [238, 186, 140]
        }
        put(x, y, c)
      } else if (y < 64) {
        const [dx, dy] = [x - 95.5, y - 31.5]
        const r = Math.hypot(dx, dy)
        const a = ((Math.atan2(dy, dx) / Math.PI + 1) * 10) % 20
        const lead = Math.min(a % 1, 1 - (a % 1)) * r < 0.9 || [5, 13, 21, 29].some((q) => Math.abs(r - q) < 0.8)
        put(x, y, lead ? null : shade(jewels[r < 5 ? 2 : (Math.floor(a) + Math.floor(r / 8)) % 4], 0.85 + hash(x, y) * 0.25))
      } else {
        put(x, y, (x + y) % 8 === 0 || (x - y + 128) % 8 === 0 ? null : shade([244, 158, 66], 0.72 + step(hash((x + y) >> 3, (x - y) >> 3), 4) * 0.4))
      }
    }
  }

  return {
    map: face.done(),
    emissiveMap: glow.done(),
  }
}

export const createBuildingTextures = () => {
  return {
    castle: texture(masonry([112, 105, 108], [50, 46, 52], 16, [32, 16, 32], 0.26), 1.5),
    brick: texture(masonry([138, 74, 58], [84, 72, 66], 4, [8, 8, 9], 0.3), 0.9),
    tiles: texture(tiles, 0.8),
    lino: texture(lino, 0.3),
    wallpaper: texture(paper, 0.2),
    rug: texture(rug, 0.2),
    ammo: texture(sheets([200, 204, 190], 16, 16, false), 0.6),
    concrete: texture(cast([168, 166, 166], [112, 106, 102]), 1),
    bunker: texture(sheets([186, 188, 198], 64, 32, true), 1),
    plaster: texture(speckled([188, 176, 156], [214, 202, 180], 16, 301), 0.5),
    panel: texture(sheets([206, 206, 212], 32, 32, true), 0.8),
    steel: texture(sheets([176, 180, 194], 16, 64, false), 0.5),
    rubber: texture(speckled([34, 34, 38], [56, 56, 62], 32, 303), 0.4),
    roof: texture(slates, 1.2),
    roofing: texture(speckled([92, 90, 94], [122, 118, 118], 32, 305), 0.5),
    timber: texture(planks([74, 52, 40], 8), 1),
    planks: texture(planks([132, 92, 56], 8), 0.9),
    cloth: texture(weave, 0.3),
    awning: texture(stripes, 0.3),
    gold: texture(bullion, 0.5),
    marble: texture(marble, 0.4),
    carpet: texture(carpet, 0.2),
    solar: texture(panels, 0.3),
    hazard: texture(hazard),
    hedge: texture(leaves, 1.2),
    slabs: texture(slab([150, 138, 124], 16, 0.16), 0.8),
    window: windows(),
    glass: stained(),
  }
}

/** A texture of the buildings, or a pair of one: the map's materials ask for them by name. */
export type BuildingTexture = {
  map: THREE.Texture
  normalMap: THREE.Texture | null
} | {
  map: THREE.Texture
  emissiveMap: THREE.Texture
}
export type BuildingTextures = ReturnType<typeof createBuildingTextures>
