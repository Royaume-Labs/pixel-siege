/* Gathers quads and boxes into one geometry. Texture coordinates are in metres. */
import * as THREE from "three"
import { TILE } from "@/game/render/royaume/textures"

export type P3 = readonly [number, number, number]

export class MeshBuilder {
  readonly #position: number[] = []
  readonly #normal: number[] = []
  readonly #uv: number[] = []
  readonly #color: number[] = []

  get empty() {
    return !this.#position.length
  }

  /** Corners counter-clockwise seen from the front, `uv` in metres, `tint` one shade per corner. */
  quad(a: P3, b: P3, c: P3, d: P3, uv: readonly (readonly [number, number])[], tint: readonly number[] = [1, 1, 1, 1]) {
    this.triangle(a, b, c, [uv[0], uv[1], uv[2]], [tint[0], tint[1], tint[2]])
    this.triangle(a, c, d, [uv[0], uv[2], uv[3]], [tint[0], tint[2], tint[3]])
  }

  triangle(a: P3, b: P3, c: P3, uv: readonly (readonly [number, number])[], tint: readonly number[] = [1, 1, 1]) {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const l = Math.hypot(n[0], n[1], n[2])
    if (l < 1e-6) return
    ;[a, b, c].forEach((p, i) => {
      this.#position.push(...p)
      this.#normal.push(n[0] / l, n[1] / l, n[2] / l)
      this.#uv.push(uv[i][0] / TILE, uv[i][1] / TILE)
      this.#color.push(tint[i], tint[i], tint[i])
    })
  }

  /** A horizontal face over a rectangle. */
  flat(x0: number, x1: number, z0: number, z1: number, y: number, tint = 1) {
    this.quad(
      [x0, y, z1],
      [x1, y, z1],
      [x1, y, z0],
      [x0, y, z0],
      [
        [x0, z1],
        [x1, z1],
        [x1, z0],
        [x0, z0],
      ],
      [tint, tint, tint, tint],
    )
  }

  /** An upright box, darker at its foot; `bottom` drops the face nobody sees. */
  box(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    {
      foot = 1,
      bottom = false,
    }: {
      foot?: number
      bottom?: boolean
    } = {},
  ) {
    const t = [foot, foot, 1, 1]
    this.quad(
      [x0, y0, z1],
      [x1, y0, z1],
      [x1, y1, z1],
      [x0, y1, z1],
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      t,
    )
    this.quad(
      [x1, y0, z0],
      [x0, y0, z0],
      [x0, y1, z0],
      [x1, y1, z0],
      [
        [-x1, y0],
        [-x0, y0],
        [-x0, y1],
        [-x1, y1],
      ],
      t,
    )
    this.quad(
      [x1, y0, z1],
      [x1, y0, z0],
      [x1, y1, z0],
      [x1, y1, z1],
      [
        [-z1, y0],
        [-z0, y0],
        [-z0, y1],
        [-z1, y1],
      ],
      t,
    )
    this.quad(
      [x0, y0, z0],
      [x0, y0, z1],
      [x0, y1, z1],
      [x0, y1, z0],
      [
        [z0, y0],
        [z1, y0],
        [z1, y1],
        [z0, y1],
      ],
      t,
    )
    this.flat(x0, x1, z0, z1, y1)
    if (bottom) this.quad(
      [x0, y0, z0],
      [x1, y0, z0],
      [x1, y0, z1],
      [x0, y0, z1],
      [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ],
      [0.7, 0.7, 0.7, 0.7],
    )
  }

  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.#position, 3))
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.#normal, 3))
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.#uv, 2))
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.#color, 3))

    return g
  }
}

/** One mesh of many copies. */
export const instances = (geometry: THREE.BufferGeometry, material: THREE.Material, matrices: readonly THREE.Matrix4[], colors?: readonly THREE.Color[]) => {
  // Without shades of its own, a plain shape would draw black.
  if (material.vertexColors && !geometry.hasAttribute("color"))
    geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geometry.getAttribute("position").count * 3).fill(1), 3))
  const mesh = new THREE.InstancedMesh(geometry, material, matrices.length)
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
  colors?.forEach((c, i) => mesh.setColorAt(i, c))
  mesh.computeBoundingSphere()

  return mesh
}

const quaternion = new THREE.Quaternion()
const UP = new THREE.Vector3(0, 1, 0)
const at = new THREE.Vector3()
const size = new THREE.Vector3()
/** Leans what a matrix places with the slope of the ground: uprights stay upright. */
export const slant = (m: THREE.Matrix4, [gx, gz]: readonly [number, number]) => {
  const e = m.elements
  for (const k of [0, 4, 8]) e[k + 1] += e[k] * gx + e[k + 2] * gz

  return m
}

/** Stands a unit shape at a place, turned about the up axis and scaled: written into `m`, which a frame may own already. */
export const set = (m: THREE.Matrix4, x: number, y: number, z: number, turn = 0, sx = 1, sy = sx, sz = sx) =>
  m.compose(at.set(x, y, z), quaternion.setFromAxisAngle(UP, turn), size.set(sx, sy, sz))

export const placed = (x: number, y: number, z: number, turn = 0, sx = 1, sy = sx, sz = sx) => set(new THREE.Matrix4(), x, y, z, turn, sx, sy, sz)
