/*
 * Draws the kingdom: the ground, the roads, the castle hill, the town and the
 * forest. Far chunks are left out, nearer when the machine draws less.
 */
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { HALF, HILL, inCity, RAMP, sceneryHeight, valueNoise } from "@/game/world/royaume/ground"
import type { KingdomScene } from "@/game/world/royaume/plan"
import { KingdomTownView } from "@/game/render/kingdom-town-view"
import { kingdomMaterial } from "@/game/render/kingdom-textures"
import { farTreeGeometry, indexed, treeGeometry } from "@/game/render/kingdom-trees"

/** Side of a chunk of lights and of trees, in metres. */
const CHUNK = 160
const TREE_CHUNK = 250
const FAR_CHUNK = 1000
/** Beyond these, the red mist hides everything small. */
const DRAW_DISTANCE = 420
const SMALL_DISTANCE = 150
/** Side of a cell of the ground, in metres. */
const CELL = 8

/**
 * Meshes shown and hidden together, judged from one point: a chunk of trees
 * from its centre, a chunk of light pools from its first lamp, a halo from
 * itself. They show while the viewer is nearer than `distance`, scaled by the
 * draw distance, plus the `margin`: the side of the chunk, standing for its
 * farthest mesh.
 */
interface Chunk {
  readonly meshes: THREE.Object3D[]
  readonly x: number
  readonly z: number
  readonly distance: number
  readonly margin: number
  /** Squared reach at the draw distance in play. */
  reach: number
  /** What its meshes show now; they are written only when it changes. */
  shown: boolean
}

const group = <T>(items: readonly T[], key: (item: T) => string) => {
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
  readonly #chunks: Chunk[] = []
  readonly #materials = new Map<string, THREE.Material>()
  readonly #town: KingdomTownView
  /** Resolves once the models stand in the town. */
  readonly ready: Promise<void>
  #scale = 1
  #position: THREE.Vector3 | null = null

  constructor(scene: KingdomScene) {
    this.#ground()
    this.#roads(scene)
    this.#patches(scene)
    this.#hill()
    this.#forest(scene)
    this.#lights(scene)
    this.#town = new KingdomTownView(scene.props)
    this.group.add(this.#town.group)
    this.ready = this.#town.ready
  }

  update(position?: THREE.Vector3) {
    if (!position) return

    this.#position = position
    this.#town.update(position)

    const chunks = this.#chunks

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]!
      const dx = position.x - chunk.x
      const dz = position.z - chunk.z
      const shown = dx * dx + dz * dz < chunk.reach

      if (shown === chunk.shown) continue

      chunk.shown = shown

      for (const mesh of chunk.meshes) mesh.visible = shown
    }
  }

  /** How far the kingdom is drawn, 1 for all of it; applied at once where the viewer stands. */
  setDrawDistance(scale: number) {
    if (scale === this.#scale) return

    this.#scale = scale

    for (const chunk of this.#chunks) chunk.reach = (chunk.distance * scale + chunk.margin) ** 2

    this.#town.setDrawDistance(scale)
    if (this.#position) this.update(this.#position)
  }

  /** Red flags turn blue, `share` going 0 to 1. */
  liberate(share: number) {
    this.#town.liberate(share)
  }

  // The kingdom has no doors to burst, panes to switch or field lights.
  burstDoor() {}
  switchPanes() {}
  dim() {}

  dispose() {
    this.#town.dispose()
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

  /** A chunk of meshes that show now, as a mesh does when it is created. */
  #chunk(x: number, z: number, distance: number, margin: number): Chunk {
    const chunk: Chunk = {
      meshes: [],
      x,
      z,
      distance,
      margin,
      reach: (distance * this.#scale + margin) ** 2,
      shown: true,
    }
    this.#chunks.push(chunk)
    return chunk
  }

  #add(mesh: THREE.InstancedMesh, chunk: Chunk) {
    mesh.computeBoundingSphere()
    mesh.receiveShadow = true
    this.group.add(mesh)
    chunk.meshes.push(mesh)
  }

  #ground() {
    const cells = (HALF * 2) / CELL
    const heights: number[] = []

    for (let j = 0; j < cells; j++) {
      for (let i = 0; i < cells; i++) {
        heights.push(sceneryHeight(-HALF + (i + 0.5) * CELL, -HALF + (j + 0.5) * CELL))
      }
    }

    const at = (i: number, j: number) => (i < 0 || j < 0 || i >= cells || j >= cells ? -20 : heights[j * cells + i]!)
    interface Surface {
      p: number[]
      n: number[]
      u: number[]
      c: number[]
      i: number[]
    }
    const surfaces = new Map<string, Surface>()
    const quad = (key: string, points: number[][], normal: number[], scale: number, tint: number) => {
      let s = surfaces.get(key)
      if (!s) surfaces.set(
        key,
        (s = {
          p: [],
          n: [],
          u: [],
          c: [],
          i: [],
        }),
      )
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
        const paved = inCity(cx, cz) && h === 0
        const top = paved ? "cobble" : "grass"
        const tint = paved ? 0.55 : 0.6 + valueNoise(cx / 70, cz / 70) * 0.5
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
        const side = "dirt"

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
          const [[ax, az], [bx, bz]] = edge as [[number, number], [number, number]]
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
        flat.customProgramCacheKey = () => "kingdom-ground"
        return flat
      })
      const mesh = new THREE.Mesh(indexed(p, n, u, c, i), material)
      mesh.receiveShadow = true
      this.group.add(mesh)
    }

    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF * 2, HALF * 2).rotateX(-Math.PI / 2),
      this.#material("water", () => new THREE.MeshLambertMaterial({ color: 0x241a30 })),
    )
    water.position.y = -1.4
    this.group.add(water)
  }

  /** A flat surface drawn over the ground, its texture by world metres. */
  #surface(key: string, corners: number[][], tint: number) {
    const p: number[] = []
    const u: number[] = []
    const c: number[] = []
    const n: number[] = []
    const index: number[] = []

    for (let k = 0; k < corners.length; k += 4) {
      const [a, b, d] = [corners[k]!, corners[k + 1]!, corners[k + 3]!].map((v) => new THREE.Vector3(v[0], v[1], v[2]))

      const normal = b!.sub(a!).cross(d!.sub(a!)).normalize()

      for (const [x, y, z] of corners.slice(k, k + 4) as [number, number, number][]) {
        p.push(x, y, z)
        n.push(normal.x, normal.y, normal.z)
        const upright = Math.abs(normal.y) < 0.5
        u.push((upright && Math.abs(normal.x) > 0.5 ? z : x) / 4, (upright ? y : -z) / 4)
        c.push(tint, tint, tint)
      }

      index.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }

    const material = this.#material(`ground:${key}`, () => {
      const flat = kingdomMaterial(key) as THREE.MeshLambertMaterial
      flat.onBeforeCompile = () => {}
      flat.customProgramCacheKey = () => "kingdom-ground"
      return flat
    })
    const mesh = new THREE.Mesh(indexed(p, n, u, c, index), material)
    mesh.receiveShadow = true
    this.group.add(mesh)
  }

  /** A rectangle facing up, south edge first. */
  #flat(x0: number, z0: number, x1: number, z1: number, y: number) {
    return [
      [x0, y, z1],
      [x1, y, z1],
      [x1, y, z0],
      [x0, y, z0],
    ]
  }

  #roads({ roads }: KingdomScene) {
    for (const dirt of [false, true]) {
      const corners = roads.filter((road) => road.dirt === dirt).flatMap(({ minx, minz, maxx, maxz }) => this.#flat(minx, minz, maxx, maxz, dirt ? 0.02 : 0.03))
      this.#surface(dirt ? "dirt" : "cobble", corners, dirt ? 0.8 : 1)
    }
  }

  /** Earth and grass under the set pieces, below the paved roads. */
  #patches({ patches }: KingdomScene) {
    for (const ground of ["dirt", "grass"] as const) {
      const corners = patches
        .filter((patch) => patch.ground === ground)
        .flatMap(({ minx, minz, maxx, maxz, y }) => this.#flat(minx, minz, maxx, maxz, y + 0.015))
      if (corners.length) this.#surface(ground, corners, 0.7)
    }
  }

  /** The castle hill and the ramp that climbs it. */
  #hill() {
    const { minx, maxx, minz, maxz, h } = HILL
    const { half, top, foot } = RAMP
    this.#surface("cobble", this.#flat(minx, minz, maxx, maxz, h), 0.8)
    this.#surface(
      "cobble",
      [
        [-half, 0.04, foot],
        [half, 0.04, foot],
        [half, h, top],
        [-half, h, top],
      ],
      1,
    )
    const wall = (ax: number, az: number, bx: number, bz: number) => [
      [ax, 0, az],
      [bx, 0, bz],
      [bx, h, bz],
      [ax, h, az],
    ]
    const side = (x: number, from: number, to: number) => [
      [x, 0, from],
      [x, 0, to],
      [x, to === top ? h : 0, to],
      [x, from === top ? h : 0, from],
    ]
    this.#surface(
      "stone",
      [
        ...wall(minx, maxz, maxx, maxz),
        ...wall(maxx, maxz, maxx, minz),
        ...wall(maxx, minz, minx, minz),
        ...wall(minx, minz, minx, maxz),
        ...side(half, foot, top),
        ...side(-half, top, foot),
      ],
      0.9,
    )
  }

  #forest({ trees }: KingdomScene) {
    const near = new Map<string, THREE.BufferGeometry>()
    const leaves = this.#material("leaves", () => {
      const material = kingdomMaterial("leaf") as THREE.MeshLambertMaterial
      material.onBeforeCompile = () => {}
      material.customProgramCacheKey = () => "kingdom-leaves"
      return material
    })
    const far = this.#material("far-trees", () => new THREE.MeshLambertMaterial({ vertexColors: true }))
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
      (t) => `${t.species}|${t.size}|${Math.floor(t.x / TREE_CHUNK)}|${Math.floor(t.z / TREE_CHUNK)}`,
    )

    const chunks = new Map<string, Chunk>()

    for (const list of groups.values()) {
      const first = list[0]!
      const key = `${first.species}|${first.size}`
      let geometry = near.get(key)

      if (!geometry) {
        near.set(key, (geometry = treeGeometry(first.species, first.size)))
      }

      const mesh = new THREE.InstancedMesh(geometry, leaves, list.length)
      list.forEach((tree, n) => mesh.setMatrixAt(n, place(tree)))

      const i = Math.floor(first.x / TREE_CHUNK)
      const j = Math.floor(first.z / TREE_CHUNK)
      const cell = `${i}|${j}`
      let chunk = chunks.get(cell)

      if (!chunk) chunks.set(cell, (chunk = this.#chunk((i + 0.5) * TREE_CHUNK, (j + 0.5) * TREE_CHUNK, DRAW_DISTANCE, TREE_CHUNK)))
      this.#add(mesh, chunk)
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
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = 64
    const g = canvas.getContext("2d")!
    const radial = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    radial.addColorStop(0, "rgba(255,255,255,1)")
    radial.addColorStop(0.35, "rgba(255,255,255,.35)")
    radial.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = radial
    g.fillRect(0, 0, 64, 64)
    const map = new THREE.CanvasTexture(canvas)
    const additive = { map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }
    const halo = this.#material("halo", () => new THREE.SpriteMaterial({ ...additive, color: 0xffa640, opacity: 0.55 })) as THREE.SpriteMaterial

    for (const [x, y, z, size] of glows) {
      const sprite = new THREE.Sprite(halo)
      sprite.position.set(x, y, z)
      sprite.scale.setScalar(size)
      this.group.add(sprite)
      this.#chunk(x, z, SMALL_DISTANCE, 0).meshes.push(sprite)
    }

    const patch = this.#material(
      "patch",
      () => new THREE.MeshBasicMaterial({ ...additive, color: 0xff9a38, opacity: 0.4, polygonOffset: true, polygonOffsetFactor: -4 }),
    )
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    const matrix = new THREE.Matrix4()

    for (const list of group(pools, ([x, , z]) => `${Math.floor(x / CHUNK)}|${Math.floor(z / CHUNK)}`).values()) {
      const mesh = new THREE.InstancedMesh(plane, patch, list.length)
      list.forEach(([x, y, z, size], n) => {
        mesh.setMatrixAt(n, matrix.makeScale(size, 1, size).setPosition(x, y, z))
      })
      const [x, , z] = list[0]!
      this.#add(mesh, this.#chunk(x, z, SMALL_DISTANCE, CHUNK))
    }
  }
}
