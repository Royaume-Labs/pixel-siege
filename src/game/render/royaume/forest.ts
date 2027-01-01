/* Trees, bushes, grass and rocks: everything that grows, and sways, on the relief. */
import * as THREE from "three"
import { FALLS, GRID_HALF, TREE_COUNT, WATER_Y } from "@/game/world/royaume/config"
import { heightAt, kindAt } from "@/game/world/royaume/grid"
import { isCovered } from "@/game/world/royaume/models"
import { GROWTH, boulders } from "@/game/world/royaume/nature"
import { ROAD_LINES } from "@/game/world/royaume/roads"
import { hash, noise, seeded } from "@/game/world/royaume/noise"
import type { Context } from "@/game/render/royaume/context"
import { instances, placed } from "@/game/render/royaume/mesh-builder"
import { surface } from "@/game/render/royaume/surface"
import { inStream, streamY, upstream } from "@/game/render/royaume/streams"
import { groundAt, reliefAt } from "@/game/render/royaume/terrain"
import { isKept } from "@/game/render/royaume/outskirts"

/** Shifts the corners of a shape, the same way for corners that touch. */
const rough = (g: THREE.BufferGeometry, amount: number, seed: number) => {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [
      p.getX(i),
      p.getY(i),
      p.getZ(i),
    ]
    const h = (k: number) => (hash(Math.round(x * 50) + k * 977 + seed, Math.round(y * 50) * 31 + Math.round(z * 50) * 7) - 0.5) * amount
    p.setXYZ(i, x + h(1), y + h(2), z + h(3))
  }

  return g
}

/** Joins coloured shapes into one geometry. */
interface Part {
  g: THREE.BufferGeometry
  dark: THREE.Color
  light: THREE.Color
}

const join = (parts: readonly Part[]) => {
  const position: number[] = []
  const color: number[] = []
  const uv: number[] = []
  for (const { g, dark, light } of parts) {
    const flat = g.index ? g.toNonIndexed() : g
    const p = flat.attributes.position
    flat.computeBoundingBox()
    const { min, max } = flat.boundingBox ?? new THREE.Box3()
    const c = new THREE.Color()
    for (let i = 0; i < p.count; i++) {
      const k = (p.getY(i) - min.y) / (max.y - min.y || 1)
      // Darker underneath and near the trunk, lighter at the tips.
      c.lerpColors(dark, light, k * 0.5 + Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / (max.x || 1)) * 0.5)
      position.push(p.getX(i), p.getY(i), p.getZ(i))
      color.push(c.r, c.g, c.b)
      uv.push((p.getX(i) + p.getZ(i) * 0.7) / 8, p.getY(i) / 8)
    }
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  out.setAttribute("color", new THREE.Float32BufferAttribute(color, 3))
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  out.computeVertexNormals()

  return out
}

const paved = new Set<string>()
for (const { line, width } of ROAD_LINES) {
  for (const p of line)
    for (let a = -width / 2 - 1.2; a <= width / 2 + 1.2; a += 0.5)
      for (const b of [-0.5, 0, 0.5]) paved.add(`${Math.floor(p.x + p.nx * a - p.nz * b)},${Math.floor(p.z + p.nz * a + p.nx * b)}`)
}
const offRoad = (x: number, z: number) => !paved.has(`${Math.floor(x)},${Math.floor(z)}`)

const C = (hex: number) => new THREE.Color(hex)
const TRUNK = { dark: C(0x3a2a20), light: C(0x6b5140) }

/** `bare`: metres of trunk under the lowest branches; `girth` thickens it for the eye far away. */
const pine = (seed: number, tiers: number, sides: number, bare: number, girth = 1) => {
  const h0 = 3 + bare
  const parts: Part[] = [{ g: new THREE.CylinderGeometry(0.22 * girth, 0.36 * girth, h0, 5, 1, true).translate(0, h0 / 2, 0), ...TRUNK }]
  for (let i = 0; i < tiers; i++) {
    const k = i / (tiers - 1)
    const r = 2.7 * (1 - k * 0.76)
    const h = 3.1 - k * 0.7
    const g = new THREE.ConeGeometry(r, h, sides, 1, true).rotateY(i * 0.9 + seed)
    parts.push({ g: rough(g, 0.55, seed + i).translate(0, 2.6 + bare + (8.6 / (tiers - 1)) * i, 0), dark: C(0x6f8a72), light: C(0xc8dcae) })
  }

  return join(parts)
}

const broadleaf = (seed: number, dark: number, light: number) => {
  const parts: Part[] = [{ g: new THREE.CylinderGeometry(0.28, 0.46, 4, 6).translate(0, 2, 0), ...TRUNK }]
  const blobs = [
    [0, 5.6, 0, 2.5],
    [1.6, 4.8, 0.5, 1.7],
    [-1.4, 5, 0.9, 1.8],
    [0.2, 4.7, -1.6, 1.7],
    [0.3, 7.2, 0.2, 1.7],
  ]
  blobs.forEach(([x, y, z, r], i) =>
    parts.push({ g: rough(new THREE.IcosahedronGeometry(r, 1), 0.5, seed + i).translate(x, y, z), dark: C(dark), light: C(light) }),
  )

  return join(parts)
}

export const buildForest = ({ root, shared, textures: t }: Context) => {
  const random = seeded(20)
  const foliage = surface(shared, { map: t.foliage.map, vertexColors: true, flatShading: true, side: THREE.DoubleSide, color: 0xffffff }, { wind: 0.034 })
  const leaves = surface(shared, { vertexColors: true, flatShading: true }, { wind: 0.036 })
  const pines = [
    pine(1, 5, 7, 0.9),
    pine(4, 6, 6, 0.6),
    pine(9, 4, 7, 1.2),
  ]
  const farPine = pine(2, 3, 5, 1.8, 1.7)
  const trees = [
    broadleaf(1, 0x24401f, 0x5f8436),
    broadleaf(5, 0x4a1414, 0x8c2c20),
  ]

  /** Trees by square of 320 m, so that what is behind the eye is not drawn. */
  const chunks = new Map<
    string,
    {
      geometry: THREE.BufferGeometry
      material: THREE.Material
      shadow: boolean
      list: THREE.Matrix4[]
      colors: THREE.Color[]
    }
  >()
  const plant = (id: string, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, s: number, tall: number) => {
    const far = Math.max(Math.abs(x), Math.abs(z)) > GRID_HALF
    const side = far ? 420 : 320
    const key = `${id}:${Math.floor(x / side)}:${Math.floor(z / side)}:${far}`
    let chunk = chunks.get(key)
    if (!chunk) chunks.set(
      key,
      (chunk = {
        geometry,
        material,
        shadow: !far,
        list: [],
        colors: [],
      }),
    )
    chunk.list.push(placed(x, y, z, random() * 6.3, s, s * tall, s))
    const v = 0.72 + random() * 0.5
    chunk.colors.push(new THREE.Color(v * (0.94 + random() * 0.14), v, v * (0.9 + random() * 0.12)))
  }

  let grown = 0
  for (let tries = 0; tries < TREE_COUNT * 14 && grown < TREE_COUNT; tries++) {
    // Denser near the fortress, where one looks.
    const r = 250 + 1050 * random() ** 1.35
    const a = random() * Math.PI * 2
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 1.02 + 20]
    const near = Math.max(Math.abs(x), Math.abs(z)) < GRID_HALF - 6
    if (near && (kindAt(x, z) !== "." || inStream(x, z, 5) || isKept(x, z))) continue
    if (noise(x / 60 + 5, z / 60) < 0.22) continue
    const y = reliefAt(x, z)
    if (y > 190 || y < 1) continue
    const slope = Math.max(
      Math.abs(reliefAt(x + 4, z) - y),
      Math.abs(reliefAt(x, z + 4) - y),
      Math.abs(reliefAt(x - 4, z) - y),
      Math.abs(reliefAt(x, z - 4) - y),
    )
    if (slope > 3.4) continue
    grown++
    const s = 0.95 + random() * 0.85
    const foot = groundAt(x, z)
    if (near) plant(`p${grown % 3}`, pines[grown % 3], foliage, x, foot - 0.25, z, s, 0.95 + random() * 0.35)
    else plant("far", farPine, foliage, x, foot - 0.4, z, s * 1.25, 1.1)
  }

  // The ledges between the sectors: small pines, bushes and a few red trees.
  const bushes: THREE.Matrix4[] = []
  const bushColors: THREE.Color[] = []
  const tufts: THREE.Matrix4[] = []
  const tuftColors: THREE.Color[] = []
  const rocks: THREE.Matrix4[] = []
  const rockColors: THREE.Color[] = []
  const grey = () => new THREE.Color().setScalar(0.7 + random() * 0.45)
  const green = () => new THREE.Color().setHSL(0.22 + random() * 0.09, 0.36 + random() * 0.12, 0.1 + random() * 0.07)
  /** Over the painted leaves: a little paler, some gone yellow. */
  const leafy = () => new THREE.Color(1 + random() * 0.9, 1.3 + random() * 0.5, 0.8 + random() * 0.4)
  for (let i = 0; i < 60000; i++) {
    const x = (random() * 2 - 1) * 560
    const z = (random() * 2 - 1) * 560
    const k = kindAt(x, z)
    // Boulders fallen at the foot of the cliffs, half in the water.
    if (
      k === "w" &&
      random() < 0.6 &&
      [
        [5, 0],
        [-5, 0],
        [0, 5],
        [0, -5],
      ].some(([a, b]) => ".li".includes(kindAt(x + a, z + b)))
    ) {
      rocks.push(placed(x, WATER_Y - 0.3, z, random() * 6.3, 1 + random() * 2.6, 0.8 + random() * 1.8, 1 + random() * 2.6))
      rockColors.push(grey())
    }
    if (k !== "l" && k !== "." && k !== "g" && k !== "i") continue
    const y = groundAt(x, z)
    if (y < WATER_Y + 1 || isKept(x, z)) continue
    const slope = Math.max(
      Math.abs(reliefAt(x + 2.5, z) - y),
      Math.abs(reliefAt(x, z + 2.5) - y),
      Math.abs(reliefAt(x - 2.5, z) - y),
      Math.abs(reliefAt(x, z - 2.5) - y),
    )
    const pick = random()
    if (slope > 3) continue
    if (k === "." && pick < 0.09) {
      if (pick < 0.025) {
        const s = 0.6 + random() ** 3 * 2.6
        rocks.push(placed(x, y, z, random() * 6.3, s, s * (0.6 + random() * 0.4), s))
        rockColors.push(grey())
      } else {
        bushes.push(placed(x, y, z, random() * 6.3, 0.8 + random() * 1.1, 0.7 + random() * 0.8))
        bushColors.push(leafy())
      }
    }
    if (k === "l" || k === "i") {
      if (pick < 0.055) plant(`p${i % 3}`, pines[i % 3], foliage, x, y - 0.3, z, 0.5 + random() * 0.45, 1)
      else if (pick < 0.075) plant(`b${i % 2}`, trees[i % 2], leaves, x, y - 0.2, z, 0.7 + random() * 0.3, 1)
      else if (pick < 0.2) {
        bushes.push(placed(x, y, z, random() * 6.3, 0.7 + random() * 1.1, 0.6 + random() * 0.8))
        bushColors.push(leafy())
      }
    } else if (pick < 0.012 && Math.hypot(x + 32, z - 440) > 66 && k !== ".") {
      plant(`b${i % 2}`, trees[i % 2], leaves, x, y - 0.2, z, 0.9 + random() * 0.3, 1)
    }
    if (pick > 0.35 && !(k === "g" && (Math.hypot(x + 32, z - 452) < 17 || Math.abs(x + 32) < 7))) {
      for (let j = 0; j < (k === "g" ? 9 : 3); j++) {
        const [tx, tz] = [x + (random() - 0.5) * 3, z + (random() - 0.5) * 3]
        if (kindAt(tx, tz) !== k || isCovered(tx, tz)) continue
        tufts.push(placed(tx, groundAt(tx, tz) - 0.05, tz, random() * 6.3, 0.7 + random() * 0.7, 0.55 + random() * 0.75))
        tuftColors.push(green())
      }
    }
  }

  // Fallen from the mountains, among the first trees.
  for (let i = 0; i < 420; i++) {
    const [a, r] = [random() * 6.283, 660 + random() * 520]
    const [x, z, s] = [Math.cos(a) * r, Math.sin(a) * r, 2.5 + random() ** 2 * 8]
    const y = groundAt(x, z)
    if (y > 200) continue
    rocks.push(placed(x, y - s * 0.15, z, random() * 6.3, s, s * (0.6 + random() * 0.4), s))
    rockColors.push(grey())
  }

  // Great rocks hold the lip of each fall, smaller ones line the stream.
  for (const f of FALLS) {
    for (let back = 1; back < 170; back += 6 + random() * 7) {
      for (const side of [-1, 1]) {
        const lip = back < 14
        const p = upstream(f, back + random() * 3, side * (lip ? f.width / 2 + 2.5 : f.width / 2 - 1 + random() * 3))
        const s = lip ? 3.4 + random() * 1.6 : 0.8 + random() * 1.5
        rocks.push(placed(p.x, streamY(f, back) - (lip ? 0.6 : 0.3), p.z, random() * 6.3, s, s * 0.8, s))
        rockColors.push(grey())
      }
    }
  }
  GROWTH.forEach((g, i) => {
    if (g.kind === "pine") plant(`p${i % 3}`, pines[i % 3], foliage, g.x, g.y - 0.2, g.z, g.size, 1)
    else if (g.kind !== "rock") plant(`b${Number(g.kind === "red")}`, trees[Number(g.kind === "red")], leaves, g.x, g.y - 0.2, g.z, g.size, 1)
    else {
      for (const r of boulders(g)) {
        rocks.push(placed(r.x, g.y + 0.1, r.z, r.turn, r.size, r.size * 0.8, r.size))
        rockColors.push(grey())
      }
    }
  })
  // Grass in the sectors, thick here, bare there, never on a road.
  for (let i = 0; i < 90000; i++) {
    const [x, z] = [(random() * 2 - 1) * 470, (random() * 2 - 1) * 470]
    if (!"1234".includes(kindAt(x, z)) || noise(x / 17 + 3, z / 17) < 0.42 || !offRoad(x, z) || isCovered(x, z)) continue
    tufts.push(placed(x, heightAt(x, z) - 0.04, z, random() * 6.3, 0.6 + random() * 0.8, 0.4 + random() * 0.75))
    tuftColors.push(green())
  }

  for (const { geometry, material, shadow, list, colors } of chunks.values()) {
    const mesh = instances(geometry, material, list, colors)
    mesh.castShadow = mesh.receiveShadow = shadow
    root.add(mesh)
  }
  const bush = join([
    { g: rough(new THREE.IcosahedronGeometry(1, 1), 0.35, 3).translate(0, 0.6, 0), dark: C(0x8a8a8a), light: C(0xffffff) },
    { g: rough(new THREE.IcosahedronGeometry(0.7, 1), 0.3, 8).translate(0.8, 0.4, 0.3), dark: C(0x8a8a8a), light: C(0xffffff) },
  ])
  const rock = rough(new THREE.DodecahedronGeometry(1, 0), 0.5, 6)
  const blades = new THREE.BufferGeometry()
  const p: number[] = []
  const c: number[] = []
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4
    const r = 0.1 + (i % 3) * 0.14
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const [dx, dz] = [Math.cos(a * 1.7) * 0.05, Math.sin(a * 1.7) * 0.05]
    const h = 0.42 + (i % 4) * 0.13
    p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + Math.cos(a) * 0.16, h, z + Math.sin(a) * 0.16)
    c.push(0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1.35, 1.35, 1.1)
  }
  blades.setAttribute("position", new THREE.Float32BufferAttribute(p, 3))
  blades.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(p.length / 3).fill([0, 1, 0]).flat(), 3))
  blades.setAttribute("color", new THREE.Float32BufferAttribute(c, 3))

  const bushMesh = instances(bush, surface(shared, { map: t.foliage.map, vertexColors: true, flatShading: true }, { wind: 0.13 }), bushes, bushColors)
  const rockMesh = instances(rock, surface(shared, { map: t.rock, flatShading: true }), rocks, rockColors)
  bushMesh.castShadow = bushMesh.receiveShadow = rockMesh.castShadow = rockMesh.receiveShadow = true
  root.add(bushMesh, rockMesh)
  // Drawn by squares too: grass is the most numerous of all.
  const material = surface(shared, { vertexColors: true, side: THREE.DoubleSide }, { wind: 0.62 })
  const squares = new Map<string, number[]>()
  tufts.forEach((m, i) => {
    const key = `${Math.floor(m.elements[12] / 140)}:${Math.floor(m.elements[14] / 140)}`
    const list = squares.get(key)
    if (list) list.push(i)
    else squares.set(key, [i])
  })
  for (const list of squares.values()) {
    const mesh = instances(
      blades,
      material,
      list.map((i) => tufts[i]),
      list.map((i) => tuftColors[i]),
    )
    mesh.receiveShadow = true
    root.add(mesh)
  }
}
