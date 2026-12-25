/* The pixel surfaces of the kingdom, painted once on small canvases. */
import * as THREE from 'three'
import { draws } from '../world/royaume/builder.ts'

type Paint = (g: CanvasRenderingContext2D) => void

function canvas(width: number, height: number, paint: Paint, repeat = true) {
  const element = document.createElement('canvas')
  element.width = width
  element.height = height
  paint(element.getContext('2d')!)
  const texture = new THREE.CanvasTexture(element)
  texture.magFilter = THREE.NearestFilter
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

const shade = (hex: number, k: number) =>
  `rgb(${[(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) =>
    Math.max(0, Math.min(255, (v * k) | 0)),
  )})`

function bricks(
  base: number,
  mortar: number,
  bw: number,
  bh: number,
  seed: number,
  jitter = 0.14,
) {
  return canvas(32, 32, (g) => {
    const r = draws(seed)
    g.fillStyle = shade(mortar, 1)
    g.fillRect(0, 0, 32, 32)
    for (let y = 0, row = 0; y < 32; y += bh, row++) {
      for (let x = (-(row % 2) * bw) / 2; x < 32; x += bw) {
        const k = 1 + r.range(-jitter, jitter)
        g.fillStyle = shade(base, k)
        g.fillRect(x, y, bw - 1, bh - 1)
        g.fillStyle = shade(base, k * 1.12)
        g.fillRect(x, y, bw - 1, 1)
        for (let i = 0; i < 6; i++) {
          g.fillStyle = shade(base, k * r.range(0.85, 1.15))
          g.fillRect(x + r.int(0, bw - 2), y + r.int(0, bh - 2), 1, 1)
        }
      }
    }
  })
}

function noise(base: number, jitter: number, seed: number, size = 16) {
  return canvas(size, size, (g) => {
    const r = draws(seed)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        g.fillStyle = shade(base, 1 + r.range(-jitter, jitter))
        g.fillRect(x, y, 1, 1)
      }
    }
  })
}

const stripes = (a: number, b: number) =>
  canvas(16, 16, (g) => {
    for (let x = 0; x < 16; x += 4) {
      g.fillStyle = shade(x % 8 ? a : b, 1)
      g.fillRect(x, 0, 4, 16)
    }
  })

/** The crown of the kingdom, 12 by 8 pixels. */
function crown(g: CanvasRenderingContext2D, x: number, y: number) {
  const rows = [
    'o....oo....o',
    'oo..o..o..oo',
    'o.oo....oo.o',
    'o..........o',
    'oooooooooooo',
    'o.o.o..o.o.o',
    'oooooooooooo',
  ]
  g.fillStyle = '#f2c14a'
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === 'o') g.fillRect(x + i, y + j, 1, 1)
    }
  })
}

const banner = () =>
  canvas(
    20,
    46,
    (g) => {
      g.fillStyle = '#4a2c06'
      g.fillRect(0, 0, 20, 46)
      g.fillStyle = '#d9a93a'
      g.fillRect(1, 1, 18, 44)
      g.fillStyle = '#9c2228'
      g.fillRect(2, 2, 16, 42)
      crown(g, 4, 16)
    },
    false,
  )

const emblem = () => canvas(12, 8, (g) => crown(g, 0, 0), false)

const quarantine = () =>
  canvas(
    160,
    96,
    (g) => {
      g.fillStyle = '#8e2226'
      g.fillRect(0, 0, 160, 96)
      g.strokeStyle = '#e8e0d0'
      g.lineWidth = 3
      g.strokeRect(3, 3, 154, 90)
      g.fillStyle = '#f1ead8'
      g.font = 'bold 22px monospace'
      g.fillText('ZONE', 12, 30)
      g.font = 'bold 17px monospace'
      g.fillText('QUARANTAINE', 12, 52)
      g.font = 'bold 34px monospace'
      g.fillText('A-3', 12, 85)
    },
    false,
  )

const hazard = () =>
  canvas(16, 16, (g) => {
    g.fillStyle = '#e2b12c'
    g.fillRect(0, 0, 16, 16)
    g.fillStyle = '#26232a'
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if ((x + y) % 8 < 4) g.fillRect(x, y, 1, 1)
      }
    }
  })

const rose = () =>
  canvas(
    32,
    32,
    (g) => {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const d = Math.hypot(x - 15.5, y - 15.5)
          if (d > 15.5) continue
          const a = Math.atan2(y - 15.5, x - 15.5)
          const lead =
            d > 13 || Math.abs(Math.sin(a * 6)) < 0.25 || Math.abs(d - 7) < 1
          const glass = Math.floor(a * 2) & 1 ? '#ff7a3a' : '#ffd060'
          g.fillStyle = lead
            ? '#3a3040'
            : d < 3
              ? '#fff0a0'
              : d < 7
                ? '#ffb54a'
                : glass
          g.fillRect(x, y, 1, 1)
        }
      }
    },
    false,
  )

const SURFACES: Record<string, () => THREE.Texture> = {
  stone: () => bricks(0xaa9ca8, 0x6c6274, 16, 8, 1),
  stoneLight: () => bricks(0xbdb0a8, 0x857a7a, 16, 8, 2, 0.1),
  stoneDark: () => bricks(0x6a6274, 0x433d4e, 16, 8, 3),
  sand: () => bricks(0xd9b77c, 0xa8855a, 16, 16, 4, 0.08),
  brick: () => bricks(0x9a5a48, 0x6a4038, 8, 4, 5),
  plaster: () => noise(0xd2bc98, 0.06, 6),
  plasterRose: () => noise(0xc39a8a, 0.06, 7),
  plasterGrey: () => noise(0xa8a0a8, 0.06, 8),
  timber: () => noise(0x55372a, 0.14, 9),
  plank: () => bricks(0x8a5f3c, 0x4e3524, 32, 8, 10),
  roofRed: () => bricks(0x8c3d38, 0x5c2628, 8, 8, 11, 0.18),
  roofBrown: () => bricks(0x6b4638, 0x442b24, 8, 8, 12, 0.18),
  roofSlate: () => bricks(0x4d5272, 0x30334c, 8, 8, 13, 0.18),
  cobble: () => bricks(0x8b8288, 0x665d68, 8, 8, 14, 0.12),
  road: () => bricks(0x6e6670, 0x554e5a, 8, 8, 15, 0.1),
  dirt: () => noise(0x7a5a40, 0.16, 16),
  grass: () => noise(0x3f5e2a, 0.13, 17),
  leaf: () => noise(0xffffff, 0.22, 18, 8),
  olive: () => noise(0x59633a, 0.09, 20),
  metal: () => noise(0x3b3a44, 0.1, 21),
  white: () => noise(0xe8e4dc, 0.05, 22),
  red: () => noise(0xa82a2a, 0.08, 23),
  gold: () => noise(0xf2b632, 0.1, 24),
  awningRed: () => stripes(0xc33a34, 0xe9e2d5),
  awningBlue: () => stripes(0x3a5a9c, 0xe9e2d5),
  black: () => noise(0x24222a, 0.12, 25),
  thatch: () => bricks(0xb89248, 0x7a5c2c, 4, 16, 26, 0.22),
  moss: () => noise(0x55603a, 0.2, 27),
  blood: () => noise(0x5a0d10, 0.3, 28),
  bone: () => noise(0xddd2b6, 0.12, 29),
  skin: () => noise(0xb49080, 0.18, 30),
  rag: () => noise(0x3c3844, 0.2, 31),
  ragBrown: () => noise(0x5c4434, 0.2, 32),
  ragGreen: () => noise(0x46543a, 0.2, 33),
  char: () => noise(0x2a2426, 0.3, 34),
  cloth: () => noise(0xd8d0bc, 0.08, 35),
  blueWood: () => bricks(0x3e5a70, 0x2a3a4a, 8, 32, 36),
  greenWood: () => bricks(0x466048, 0x2c3e30, 8, 32, 37),
  flag: () => noise(0xa8262a, 0.08, 40),
}

/** Surfaces drawn whole on their face instead of tiled. */
const PICTURES: Record<string, () => THREE.Texture> = {
  banner,
  emblem,
  quarantine,
  hazard,
  rose,
}

/** Colour and glow of the surfaces that give light. */
const LIT: Record<string, [color: number, emissive: number, power: number]> = {
  winLit: [0x3a2410, 0xffb04a, 1.6],
  lamp: [0x3a2a10, 0xffc560, 2.6],
  flood: [0xffffff, 0xfff0c8, 2.4],
  ember: [0x401000, 0xff6a18, 2.4],
}

/**
 * Tiles a texture by world position, so that one unit box scaled to any size
 * keeps its bricks at the same scale.
 */
function tileByWorld(material: THREE.MeshLambertMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      vec4 boxWorld = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        boxWorld = instanceMatrix * boxWorld;
      #endif
      boxWorld = modelMatrix * boxWorld;
      vec3 boxNormal = abs(normal);
      vMapUv = (boxNormal.y > 0.5 ? boxWorld.xz
        : boxNormal.x > 0.5 ? boxWorld.zy : boxWorld.xy) / 2.0;`,
    )
  }
  material.customProgramCacheKey = () => 'kingdom-tiled'
  return material
}

export function kingdomMaterial(key: string): THREE.Material {
  const lit = LIT[key]
  if (lit) {
    const [color, emissive, emissiveIntensity] = lit
    return new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity })
  }
  if (key === 'winDark') {
    return new THREE.MeshLambertMaterial({ color: 0x252a40 })
  }
  if (key === 'smoke') {
    return new THREE.MeshLambertMaterial({
      color: 0x3a2c40,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
  }
  const picture = PICTURES[key]
  if (picture) {
    const map = picture()
    return new THREE.MeshLambertMaterial({
      map,
      alphaTest: 0.5,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: 0.18,
    })
  }
  const map = (SURFACES[key] ?? SURFACES.stone!)()
  return tileByWorld(new THREE.MeshLambertMaterial({ map, vertexColors: true }))
}
