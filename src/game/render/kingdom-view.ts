/*
 * Draws the kingdom: every box of the plan as an instance of one cube, the
 * ground around, and the forest. Far chunks are left out.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Box } from '../world/royaume/builder.ts'
import {
  CASTLE,
  HALF,
  inCity,
  sceneryHeight,
  valueNoise,
} from '../world/royaume/ground.ts'
import type { KingdomScene } from '../world/royaume/plan.ts'
import { KingdomDecorView } from './kingdom-decor-view.ts'
import type { Emitter } from './lights-view.ts'
import { kingdomMaterial } from './kingdom-textures.ts'
import { farTreeGeometry, indexed, treeGeometry } from './kingdom-trees.ts'

/** Side of a chunk of boxes and of trees, in metres. */
const CHUNK = 160
const TREE_CHUNK = 250
const FAR_CHUNK = 1000
/** Beyond these, the red mist hides everything small. */
const DRAW_DISTANCE = 420
const SMALL_DISTANCE = 150
/** A box this small is trim, seen from near only. */
const SMALL = 0.6
/** Side of a cell of the ground, in metres. */
const CELL = 8
/** Surfaces that cast no shadow. */
const FLAT = new Set([
  'emblem',
  'blood',
  'ember',
  'smoke',
  'road',
  'cobble',
  'rose',
  'winLit',
  'winDark',
])

interface Chunk {
  mesh: THREE.Object3D
  x: number
  z: number
  range: number
}

/** A unit cube standing on the ground, darker at its foot. */
function unitBox() {
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const position = box.getAttribute('position')
  const color: number[] = []
  for (let i = 0; i < position.count; i++) {
    const k = position.getY(i) > 0.5 ? 1 : 0.74
    color.push(k, k, k)
  }
  box.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
  return box
}

function group<T>(items: readonly T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const id = key(item)
    const list = groups.get(id)
    if (list) list.push(item)
    else groups.set(id, [item])
  }
  return groups
}

export class KingdomView {
  readonly group = new THREE.Group()
  readonly emitters: readonly Emitter[] = []
  readonly #chunks: Chunk[] = []
  readonly #materials = new Map<string, THREE.Material>()
  readonly #decor: KingdomDecorView
  /** Resolves once the decor models stand in the town. */
  readonly ready: Promise<void>

  constructor(scene: KingdomScene) {
    this.#boxes(scene.boxes)
    this.#ground()
    this.#forest(scene)
    this.#lights(scene)
    this.#decor = new KingdomDecorView(scene.props)
    this.group.add(this.#decor.group)
    this.ready = this.#decor.ready
  }

  update(position?: THREE.Vector3) {
    if (!position) return
    this.#decor.update(position)
    for (const { mesh, x, z, range } of this.#chunks) {
      mesh.visible = Math.hypot(position.x - x, position.z - z) < range
    }
  }

  // The kingdom has no doors to burst, panes to switch or field lights.
  burstDoor() {}
  switchPanes() {}
  dim() {}

  dispose() {
    this.#decor.dispose()
    this.group.removeFromParent()
    this.group.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return
      node.geometry.dispose()
      if (node instanceof THREE.InstancedMesh) node.dispose()
    })
    for (const material of this.#materials.values()) material.dispose()
  }

  #material(key: string, make: () => THREE.Material) {
    let material = this.#materials.get(key)
    if (!material) this.#materials.set(key, (material = make()))
    return material
  }

  #add(mesh: THREE.InstancedMesh, x: number, z: number, range: number) {
    mesh.computeBoundingSphere()
    mesh.receiveShadow = true
    this.group.add(mesh)
    this.#chunks.push({ mesh, x, z, range })
  }

  #boxes(boxes: readonly Box[]) {
    const geometry = unitBox()
    const matrix = new THREE.Matrix4()
    const groups = group(boxes, ({ key, x, z, w, h, d }) => {
      const small = Math.max(w, h, d) < SMALL ? 1 : 0
      return `${key}|${small}|${Math.floor(x / CHUNK)}|${Math.floor(z / CHUNK)}`
    })
    for (const [id, list] of groups) {
      const [key, small, i, j] = id.split('|') as [
        string,
        string,
        string,
        string,
      ]
      const mesh = new THREE.InstancedMesh(
        geometry,
        this.#material(key, () => kingdomMaterial(key)),
        list.length,
      )
      list.forEach(({ x, y, z, w, h, d }, n) => {
        mesh.setMatrixAt(n, matrix.makeScale(w, h, d).setPosition(x, y, z))
      })
      mesh.castShadow = !FLAT.has(key) && small === '0'
      const x = (Number(i) + 0.5) * CHUNK
      const z = (Number(j) + 0.5) * CHUNK
      // The castle and the walls stand out of the mist.
      const range = small === '1' ? SMALL_DISTANCE : DRAW_DISTANCE
      this.#add(mesh, x, z, z < CASTLE.z + CASTLE.rz ? range * 2 : range)
    }
  }

  #ground() {
    const cells = (HALF * 2) / CELL
    const heights: number[] = []
    for (let j = 0; j < cells; j++) {
      for (let i = 0; i < cells; i++) {
        heights.push(
          sceneryHeight(-HALF + (i + 0.5) * CELL, -HALF + (j + 0.5) * CELL),
        )
      }
    }
    const at = (i: number, j: number) =>
      i < 0 || j < 0 || i >= cells || j >= cells ? -20 : heights[j * cells + i]!
    interface Surface {
      p: number[]
      n: number[]
      u: number[]
      c: number[]
      i: number[]
    }
    const surfaces = new Map<string, Surface>()
    const quad = (
      key: string,
      points: number[][],
      normal: number[],
      scale: number,
      tint: number,
    ) => {
      let s = surfaces.get(key)
      if (!s) surfaces.set(key, (s = { p: [], n: [], u: [], c: [], i: [] }))
      const start = s.p.length / 3
      for (const [x, y, z] of points as [number, number, number][]) {
        s.p.push(x, y, z)
        s.n.push(...normal)
        s.u.push((normal[0] ? z : x) / scale, (normal[1] ? -z : y) / scale)
        s.c.push(tint, tint, tint)
      }
      s.i.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
    for (let j = 0; j < cells; j++) {
      for (let i = 0; i < cells; i++) {
        const x0 = -HALF + i * CELL
        const z0 = -HALF + j * CELL
        const x1 = x0 + CELL
        const z1 = z0 + CELL
        const cx = x0 + CELL / 2
        const cz = z0 + CELL / 2
        const h = at(i, j)
        const paved = (inCity(cx, cz) && h === 0) || h === CASTLE.h
        const top = paved ? 'cobble' : 'grass'
        const tint = paved ? 0.8 : 0.6 + valueNoise(cx / 70, cz / 70) * 0.5
        quad(
          top,
          [
            [x0, h, z1],
            [x1, h, z1],
            [x1, h, z0],
            [x0, h, z0],
          ],
          [0, 1, 0],
          paved ? 4 : 8,
          tint,
        )
        const side = h > 40 ? 'stone' : 'dirt'
        for (const [di, dj] of [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ] as const) {
          const low = at(i + di, j + dj)
          if (low >= h) continue
          const edge =
            dj === 1
              ? [
                  [x0, z1],
                  [x1, z1],
                ]
              : dj === -1
                ? [
                    [x1, z0],
                    [x0, z0],
                  ]
                : di === 1
                  ? [
                      [x1, z1],
                      [x1, z0],
                    ]
                  : [
                      [x0, z0],
                      [x0, z1],
                    ]
          const [[ax, az], [bx, bz]] = edge as [
            [number, number],
            [number, number],
          ]
          quad(
            side,
            [
              [ax, low, az],
              [bx, low, bz],
              [bx, h, bz],
              [ax, h, az],
            ],
            [di, 0, dj],
            4,
            0.9,
          )
        }
      }
    }
    for (const [key, { p, n, u, c, i }] of surfaces) {
      const material = this.#material(`ground:${key}`, () => {
        const flat = kingdomMaterial(key) as THREE.MeshLambertMaterial
        // Its own coordinates, not those of the boxes.
        flat.onBeforeCompile = () => {}
        flat.customProgramCacheKey = () => 'kingdom-ground'
        return flat
      })
      const mesh = new THREE.Mesh(indexed(p, n, u, c, i), material)
      mesh.receiveShadow = true
      this.group.add(mesh)
    }
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF * 2, HALF * 2).rotateX(-Math.PI / 2),
      this.#material(
        'water',
        () => new THREE.MeshLambertMaterial({ color: 0x241a30 }),
      ),
    )
    water.position.y = -1.4
    this.group.add(water)
  }

  #forest({ trees }: KingdomScene) {
    const near = new Map<string, THREE.BufferGeometry>()
    const leaves = this.#material('leaves', () => {
      const material = kingdomMaterial('leaf') as THREE.MeshLambertMaterial
      material.onBeforeCompile = () => {}
      material.customProgramCacheKey = () => 'kingdom-leaves'
      return material
    })
    const far = this.#material(
      'far-trees',
      () => new THREE.MeshLambertMaterial({ vertexColors: true }),
    )
    const dummy = new THREE.Object3D()
    const place = ({ x, y, z, scale, turn }: (typeof trees)[number]) => {
      dummy.position.set(x, y, z)
      dummy.rotation.y = (turn * Math.PI) / 2
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      return dummy.matrix
    }
    const groups = group(
      trees.filter((t) => !t.far),
      (t) =>
        `${t.species}|${t.size}|${Math.floor(t.x / TREE_CHUNK)}|${Math.floor(t.z / TREE_CHUNK)}`,
    )
    for (const list of groups.values()) {
      const first = list[0]!
      const key = `${first.species}|${first.size}`
      let geometry = near.get(key)
      if (!geometry) {
        near.set(key, (geometry = treeGeometry(first.species, first.size)))
      }
      const mesh = new THREE.InstancedMesh(geometry, leaves, list.length)
      list.forEach((tree, n) => mesh.setMatrixAt(n, place(tree)))
      const x = (Math.floor(first.x / TREE_CHUNK) + 0.5) * TREE_CHUNK
      const z = (Math.floor(first.z / TREE_CHUNK) + 0.5) * TREE_CHUNK
      this.#add(mesh, x, z, DRAW_DISTANCE + TREE_CHUNK)
    }
    // Far trees are two cubes each: baked into one mesh per chunk.
    const shapes = new Map<string, THREE.BufferGeometry>()
    for (const list of group(
      trees.filter((t) => t.far),
      (t) => `${Math.floor(t.x / FAR_CHUNK)}|${Math.floor(t.z / FAR_CHUNK)}`,
    ).values()) {
      const geometry = mergeGeometries(
        list.map((tree) => {
          const key = `${tree.species}|${tree.size}`
          let shape = shapes.get(key)
          if (!shape) {
            shapes.set(key, (shape = farTreeGeometry(tree.species, tree.size)))
          }
          return shape.clone().applyMatrix4(place(tree))
        }),
      )!
      const mesh = new THREE.Mesh(geometry, far)
      mesh.receiveShadow = true
      this.group.add(mesh)
    }
    for (const shape of shapes.values()) shape.dispose()
  }

  /** Faked light: a halo around each lamp and a warm patch under it. */
  #lights({ glows, pools }: KingdomScene) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const g = canvas.getContext('2d')!
    const radial = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    radial.addColorStop(0, 'rgba(255,255,255,1)')
    radial.addColorStop(0.35, 'rgba(255,255,255,.35)')
    radial.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = radial
    g.fillRect(0, 0, 64, 64)
    const map = new THREE.CanvasTexture(canvas)
    const additive = {
      map,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }
    const halo = this.#material(
      'halo',
      () =>
        new THREE.SpriteMaterial({
          ...additive,
          color: 0xffa640,
          opacity: 0.55,
        }),
    ) as THREE.SpriteMaterial
    for (const [x, y, z, size] of glows) {
      const sprite = new THREE.Sprite(halo)
      sprite.position.set(x, y, z)
      sprite.scale.setScalar(size)
      this.group.add(sprite)
      this.#chunks.push({ mesh: sprite, x, z, range: SMALL_DISTANCE })
    }
    const patch = this.#material(
      'patch',
      () =>
        new THREE.MeshBasicMaterial({
          ...additive,
          color: 0xff9a38,
          opacity: 0.4,
          polygonOffset: true,
          polygonOffsetFactor: -4,
        }),
    )
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    const matrix = new THREE.Matrix4()
    for (const list of group(
      pools,
      ([x, , z]) => `${Math.floor(x / CHUNK)}|${Math.floor(z / CHUNK)}`,
    ).values()) {
      const mesh = new THREE.InstancedMesh(plane, patch, list.length)
      list.forEach(([x, y, z, size], n) => {
        mesh.setMatrixAt(
          n,
          matrix.makeScale(size, 1, size).setPosition(x, y, z),
        )
      })
      const [x, , z] = list[0]!
      this.#add(mesh, x, z, SMALL_DISTANCE + CHUNK)
    }
  }
}
