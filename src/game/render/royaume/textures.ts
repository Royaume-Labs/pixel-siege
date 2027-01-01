/*
 * The pixel textures of the map, painted in code: 16 texels a metre, few
 * colours, low contrast. Close up a texel stays a crisp square; far away the
 * mipmaps melt it, so that nothing shimmers.
 */
import * as THREE from "three"
import { hash, smoothstep } from "@/game/world/royaume/noise"

export const TEXELS_PER_METRE = 16
const S = 128
/** Side of a tile, in metres. */
export const TILE = S / TEXELS_PER_METRE

export type Rgb = [number, number, number]
/** Colour and relief (0 to 1) of a texel. */
export type Paint = (x: number, y: number) => [Rgb, number]

/** A canvas to paint, and its context; a browser without one cannot show the map. */
export const painter = (width: number, height: number) => {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("The map is painted on canvases, and this browser draws none")

  return { canvas, ctx }
}

/** Noise that wraps around the tile. */
export const wrap = (x: number, y: number, cells: number, seed = 0) => {
  const f = cells / S
  const px = x * f
  const py = y * f
  const ix = Math.floor(px)
  const iy = Math.floor(py)
  const h = (a: number, b: number) => hash((((a % cells) + cells) % cells) + seed * 131, (((b % cells) + cells) % cells) + seed * 71)
  const u = smoothstep(0, 1, px - ix)
  const v = smoothstep(0, 1, py - iy)

  return (h(ix, iy) * (1 - u) + h(ix + 1, iy) * u) * (1 - v) + (h(ix, iy + 1) * (1 - u) + h(ix + 1, iy + 1) * u) * v
}

export const shade = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const step = (v: number, n: number) => Math.round(v * n) / n

export const texture = (paint: Paint, relief = 0) => {
  const { canvas, ctx } = painter(S, S)
  const image = ctx.createImageData(S, S)
  const heights = new Float32Array(S * S)
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const [c, h] = paint(x, y)
      image.data.set([c[0], c[1], c[2], 255], (y * S + x) * 4)
      heights[y * S + x] = h
    }
  }
  ctx.putImageData(image, 0, 0)
  const map = finish(new THREE.CanvasTexture(canvas))
  map.colorSpace = THREE.SRGBColorSpace
  if (!relief) return { map, normalMap: null }

  const normals = new Uint8Array(S * S * 4)
  const at = (x: number, y: number) => heights[((y + S) % S) * S + ((x + S) % S)]
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * relief
      const dy = (at(x, y + 1) - at(x, y - 1)) * relief
      const l = Math.hypot(dx, dy, 1)
      // Canvas rows go down, texture rows go up.
      normals.set([(dx / l) * 127 + 128, (dy / l) * 127 + 128, (1 / l) * 127 + 128, 255], ((S - 1 - y) * S + x) * 4)
    }
  }
  const normalMap = finish(new THREE.DataTexture(normals, S, S))
  normalMap.needsUpdate = true

  return { map, normalMap }
}

export const finish = <T extends THREE.Texture>(t: T) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.NearestFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8

  return t
}

/** Courses of stones with staggered, uneven joints. */
export const masonry = (base: Rgb, joint: Rgb, rowsPx: number, widths: number[], contrast: number): Paint => {
  return (x, y) => {
    const row = Math.floor(y / rowsPx)
    const w = widths[Math.floor(hash(row, 5) * widths.length)]
    const shift = Math.floor(hash(row, 9) * w)
    const sx = (x + shift) % S
    const col = Math.floor(sx / w)
    const inX = sx % w
    const inY = y % rowsPx
    const grain = step(wrap(x, y, 32, 3) * 0.6 + wrap(x, y, 64, 4) * 0.4, 5)
    if (inX === 0 || inY === rowsPx - 1) return [shade(joint, 0.9 + grain * 0.2), 0]
    const tone = 1 + (hash(col, row + 17) - 0.5) * contrast
    const lit = inY === 0 || inX === 1 ? 1.1 : inY === rowsPx - 2 || inX === w - 1 ? 0.88 : 1
    const warm = hash(col + 40, row) > 0.8 ? mix(base, [118, 100, 84], 0.35) : base

    return [shade(warm, tone * lit * (0.91 + grain * 0.18)), 0.8 + grain * 0.12]
  }
}

export const speckled = (a: Rgb, b: Rgb, scale: number, seed: number): Paint => {
  return (x, y) => {
    const n = step(wrap(x, y, scale, seed) * 0.55 + wrap(x, y, scale * 2, seed + 1) * 0.3 + wrap(x, y, 64, seed + 2) * 0.15, 6)

    return [mix(a, b, n), n]
  }
}

/** Facets of a cliff: slabs in steps, cracked. */
const cliff: Paint = (x, y) => {
  const warpX = x + wrap(x, y, 8, 21) * 14
  const warpY = y + wrap(x, y, 8, 22) * 10
  const n = wrap(warpX % S, (warpY * 0.6) % S, 8, 23) * 0.6 + wrap(x, y, 16, 24) * 0.4
  const layer = step(n, 6)
  const edge = Math.abs(n * 6 - Math.round(n * 6)) > 0.44
  const grain = step(wrap(x, y, 64, 25), 3)

  return [shade(mix([70, 68, 71], [118, 113, 110], layer), edge ? 0.72 : 0.94 + grain * 0.12), edge ? 0.1 : 0.4 + layer * 0.5]
}

const grass: Paint = (x, y) => {
  const n = step(wrap(x, y, 16, 31) * 0.5 + wrap(x, y, 32, 32) * 0.3 + wrap(x, y, 64, 33) * 0.2, 6)
  const blade = hash(x, y * 7) > 0.93 ? 1.18 : 1

  return [shade(mix([48, 66, 32], [86, 104, 48], n), blade), n]
}

export const slab =
  (base: Rgb, size: number, contrast: number): Paint =>
  (x, y) => {
    const cx = Math.floor(x / size)
    const cy = Math.floor(y / size)
    const ix = x % size
    const iy = y % size
    const grain = step(wrap(x, y, 32, 41) * 0.5 + wrap(x, y, 64, 42) * 0.5, 5)
    if (ix === 0 || iy === 0) return [shade(base, 0.68), 0]
    const lit = ix === 1 || iy === 1 ? 1.06 : 1

    return [shade(base, (1 + (hash(cx, cy + 50) - 0.5) * contrast) * lit * (0.92 + grain * 0.16)), 0.85 + grain * 0.1]
  }

export const createTextures = () => {
  const plank: Paint = (x, y) => {
    const p = Math.floor(x / 8)
    const grain = step(wrap(x * 4, y, 32, p + 60), 4)

    return x % 8 === 0 ? [[38, 26, 18], 0] : [shade([104, 74, 46], (0.86 + hash(p, 61) * 0.2) * (0.88 + grain * 0.22)), 0.7 + grain * 0.2]
  }
  const corrugated: Paint = (x, y) => {
    const wave = Math.abs((x % 8) - 4) / 4
    const rust = wrap(x, y, 8, 71) > 0.72 ? 0.82 : 1

    return [shade([205, 205, 205], (0.72 + wave * 0.28) * rust), wave]
  }
  const canvasBag: Paint = (x, y) => {
    const row = Math.floor(y / 8)
    const sx = (x + (row % 2) * 8) % 16
    const edge = sx === 0 || y % 8 === 0

    return [shade([138, 122, 88], edge ? 0.6 : 0.9 + step(wrap(x, y, 64, 81), 3) * 0.16), edge ? 0 : 1]
  }

  return {
    rampart: texture(masonry([108, 104, 102], [56, 54, 54], 16, [32], 0.22), 1.6),
    coping: texture(slab([158, 150, 141], 32, 0.14), 1.2),
    crossroads: texture(masonry([122, 110, 98], [76, 68, 62], 16, [16, 32], 0.16), 0.9),
    step: texture(slab([138, 130, 119], 64, 0.12), 0.8),
    asphalt: texture(speckled([64, 64, 68], [84, 83, 87], 32, 91), 0.4),
    wood: texture(plank, 1),
    metal: texture(corrugated, 1.2),
    bags: texture(canvasBag, 1.6),
    foliage: texture(speckled([34, 58, 34], [84, 116, 56], 32, 95)),
    grass: texture(grass).map,
    dirt: texture(speckled([74, 60, 44], [106, 88, 64], 16, 97)).map,
    rock: texture(cliff).map,
    snow: texture(speckled([186, 194, 212], [232, 236, 244], 16, 99)).map,
  }
}

export type MapTextures = ReturnType<typeof createTextures>

/** The texture of a painted canvas. */
export const crisp = (
  canvas: HTMLCanvasElement,
  {
    nearest = true,
    colours = false,
    anisotropy = 1,
  }: {
    nearest?: boolean
    colours?: boolean
    anisotropy?: number
  } = {},
) => {
  const t = new THREE.CanvasTexture(canvas)
  if (nearest) t.magFilter = THREE.NearestFilter
  if (colours) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = anisotropy

  return t
}

/** A canvas as the map paints it, and the texture made of it. */
export const painted = (
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
  look: Parameters<typeof crisp>[1] = { nearest: false },
) => {
  const { canvas, ctx } = painter(width, height)
  paint(ctx)

  return crisp(canvas, look)
}

/** The crown of the kingdom, eleven by eight. */
const CROWN = ["X....X....X", "XX..XXX..XX", "XXX.XXX.XXX", "XXXXXXXXXXX", "XXXXXXXXXXX", ".XXXXXXXXX.", "...........", ".XXXXXXXXX."]

/** The royal banner: gold crown on red, swallow-tailed. */
export const bannerTexture = () => {
  const t = painted(
    32,
    80,
    (ctx) => {
      for (let y = 0; y < 80; y++) {
        for (let x = 0; x < 32; x++) {
          if (y > 66 && y - 66 > Math.abs(x - 15.5) * 0.85) continue
          const border = x < 2 || x > 29
          const fold = 1 - 0.12 * Math.sin(x * 0.6) - hash(x, y) * 0.06
          const [r, g, b] = border ? [196, 150, 52] : [142, 22, 26]
          ctx.fillStyle = `rgb(${r * fold},${g * fold},${b * fold})`
          ctx.fillRect(x, y, 1, 1)
        }
      }
      CROWN.forEach((row, y) =>
        [...row].forEach((c, x) => {
          if (c !== "X") return
          ctx.fillStyle = y < 2 ? "#ffd978" : "#dfa63a"
          ctx.fillRect(5 + x * 2, 22 + y * 2, 2, 2)
        }),
      )
    },
    { colours: true, anisotropy: 4 },
  )

  return t
}

/** Tarmac strip across its width: kerb line, two lanes, a broken centre line. */
export const roadTexture = () =>
  painted(
    64,
    64,
    (ctx) => {
      for (let y = 0; y < 64; y++) {
        for (let x = 0; x < 64; x++) {
          const n = step(hash(x >> 1, y >> 1) * 0.5 + wrap(x * 2, y * 2, 16, 93) * 0.5, 5)
          const worn = Math.abs(Math.abs(x - 31.5) - 15) < 5 ? 0.93 : 1
          const paint = x === 4 || x === 59 || ((x === 31 || x === 32) && y < 30)
          const faded = paint && hash(x + 300, y) > 0.14
          const v = (66 + n * 18) * worn
          ctx.fillStyle = faded ? `rgb(${176 + n * 20},${170 + n * 20},${150 + n * 18})` : `rgb(${v},${v},${v + 4})`
          ctx.fillRect(x, y, 1, 1)
        }
      }
    },
    { colours: true, anisotropy: 8 },
  )

/** A soft round spot, for halos, mist and motes: read for its alpha alone. */
export const spotTexture = () =>
  painted(
    64,
    64,
    (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, "rgba(255,255,255,1)")
      g.addColorStop(0.35, "rgba(255,255,255,0.35)")
      g.addColorStop(1, "rgba(255,255,255,0)")
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 64, 64)
    },
    { nearest: false },
  )

/** The mark of the landing pad. */
export const helipadTexture = () =>
  painted(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#4b4c4e"
      ctx.fillRect(0, 0, 256, 256)
      ctx.strokeStyle = "#c9b14e"
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.arc(128, 128, 112, 0, 7)
      ctx.stroke()
      ctx.fillStyle = "#c8c5ba"
      ctx.fillRect(80, 66, 20, 124)
      ctx.fillRect(156, 66, 20, 124)
      ctx.fillRect(100, 118, 56, 20)
      const image = ctx.getImageData(0, 0, 256, 256)
      for (let i = 0; i < image.data.length; i += 4) {
        const p = i / 4
        const k = 0.86 + hash((p % 256) >> 1, (p >> 8) >> 1) * 0.2
        for (let c = 0; c < 3; c++) image.data[i + c] *= k
      }
      ctx.putImageData(image, 0, 0)
    },
    { colours: true, anisotropy: 8 },
  )
