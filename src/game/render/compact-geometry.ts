import * as THREE from 'three'

/*
 * Smaller vertex data for static models: thousands of them stay in memory, on
 * the CPU and on the GPU, for a whole game.
 */

/** Vertices a 16 bit index can address. */
const SHORT_INDEX = 65_536

/** Packs normals in bytes, texture coordinates and indices in 16 bits. */
export function compactGeometry(geometry: THREE.BufferGeometry) {
  const { normal, uv } = geometry.attributes
  if (normal) {
    // Four bytes a vertex: GPUs want vertex data aligned.
    const packed = new THREE.BufferAttribute(
      new Int8Array(normal.count * 4),
      4,
      true,
    )
    for (let i = 0; i < normal.count; i++) {
      packed.setXYZ(i, normal.getX(i), normal.getY(i), normal.getZ(i))
    }
    geometry.setAttribute('normal', packed)
  }
  // Coordinates that repeat the texture do not fit a normalised integer.
  if (uv && (uv.array as ArrayLike<number>) instanceof Float32Array) {
    const values = uv.array as Float32Array
    if (values.every((value) => value >= 0 && value <= 1)) {
      geometry.setAttribute(
        'uv',
        new THREE.BufferAttribute(
          Uint16Array.from(values, (value) => Math.round(value * 0xffff)),
          2,
          true,
        ),
      )
    }
  }
  const { index } = geometry
  if (index && geometry.attributes.position.count <= SHORT_INDEX) {
    geometry.setIndex(
      new THREE.BufferAttribute(Uint16Array.from(index.array), 1),
    )
  }
  return geometry
}
