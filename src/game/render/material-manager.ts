import * as THREE from 'three'

const TEXTURE_FILTERS = Object.freeze({
  magFilter: THREE.NearestFilter,
  minFilter: THREE.LinearMipmapLinearFilter,
  wrapS: THREE.RepeatWrapping,
  wrapT: THREE.RepeatWrapping,
})

/**
 * Darken or brighten a hex colour by a scalar factor, as the legacy
 * `shadeHex(hex, f)` helper does.
 *
 * @param {number} hex
 * @param {number} factor
 * @returns {number}
 */
export function shadeHex(hex: number, factor: number): number {
  const color = new THREE.Color(hex)
  color.multiplyScalar(factor)
  return color.getHex()
}

/**
 * Creates and reuses Three.js materials.
 *
 * Materials are cached per configuration, so two meshes asking for the same
 * colour and options share one material instead of duplicating it. The manager
 * owns the materials it creates and disposes them on `dispose()`. Textures stay
 * owned by the `AssetManager`: the manager only configures their filtering and
 * never disposes them.
 */
export class MaterialManager {
  declare disposed: any
  declare textureIds: any
  declare cache: any
  declare nextTextureId: number
  constructor() {
    this.cache = new Map()
    this.textureIds = new WeakMap()
    this.nextTextureId = 1
    this.disposed = false
  }

  /**
   * Number of cached materials.
   *
   * @returns {number}
   */
  get size(): number {
    return this.cache.size
  }

  /**
   * Return a cached or newly created material for the given colour and
   * options. `basic` produces a `MeshBasicMaterial` (used for emissive parts),
   * otherwise a `MeshLambertMaterial` like the legacy `MAT(hex, opts)`.
   *
   * @param {number} color Hex colour.
   * @param {object} [options]
   * @param {boolean} [options.basic]
   * @param {THREE.Texture} [options.texture] Texture assigned as `map`.
   * @param {boolean} [options.pixelArt] Apply pixel-art texture filtering.
   * @param {number[]} [options.repeat] Optional texture repeat `[x, y]`.
   * @returns {THREE.Material}
   */
  getMaterial(color: number, options: { basic?: boolean; texture?: THREE.Texture; pixelArt?: boolean; repeat?: number[] } = {}): THREE.Material {
    this.#assertNotDisposed()
    if (!Number.isFinite(color)) {
      throw new TypeError('Material color must be a numeric hex value')
    }

    const {
      basic = false,
      texture = null,
      pixelArt = false,
      repeat,
      ...materialOptions
    } = options
    const key = this.#buildKey(color, basic, texture, materialOptions, pixelArt)
    const cached = this.cache.get(key)
    if (cached) return cached

    if (texture && pixelArt) {
      this.configurePixelTexture(texture, { repeat })
    }
    const params = { ...materialOptions, color }
    if (texture) params.map = texture

    const material = basic
      ? new THREE.MeshBasicMaterial(params)
      : new THREE.MeshLambertMaterial(params)
    this.cache.set(key, material)
    return material
  }

  /**
   * Return a cached unlit material for an emissive colour, matching the legacy
   * `EMIT(hex)` helper.
   *
   * @param {number} color Hex colour.
   * @returns {THREE.MeshBasicMaterial}
   */
  getEmissive(color: number): THREE.MeshBasicMaterial {
    this.#assertNotDisposed()
    if (!Number.isFinite(color)) {
      throw new TypeError('Emissive color must be a numeric hex value')
    }
    const key = `emissive:${color}`
    const cached = this.cache.get(key)
    if (cached) return cached

    const material = new THREE.MeshBasicMaterial({ color })
    this.cache.set(key, material)
    return material
  }

  /**
   * Configure a texture for pixel art: nearest magnification, mipmapped
   * linear minification, repeated wrapping and sRGB colour space, preserving
   * the legacy ground texture settings.
   *
   * @param {THREE.Texture} texture
   * @param {object} [options]
   * @param {number[]} [options.repeat]
   * @returns {THREE.Texture}
   */
  configurePixelTexture(texture: THREE.Texture, { repeat }: { repeat?: number[] } = {}): THREE.Texture {
    this.#assertNotDisposed()
    if (!texture || typeof texture !== 'object') {
      throw new TypeError('configurePixelTexture requires a texture')
    }

    texture.magFilter = TEXTURE_FILTERS.magFilter
    texture.minFilter = TEXTURE_FILTERS.minFilter
    texture.wrapS = TEXTURE_FILTERS.wrapS
    texture.wrapT = TEXTURE_FILTERS.wrapT
    texture.colorSpace = THREE.SRGBColorSpace
    if (repeat) {
      texture.repeat.set(repeat[0], repeat[1])
    }
    texture.needsUpdate = true
    return texture
  }

  /**
   * Dispose every material created by the manager and clear the cache.
   * Idempotent.
   */
  dispose() {
    if (this.disposed) return
    for (const material of this.cache.values()) {
      material.dispose()
    }
    this.cache.clear()
    this.disposed = true
  }

  #buildKey(color: any, basic: any, texture: any, options: { [x: string]: any }, pixelArt: any) {
    const optionKey = Object.keys(options)
      .sort()
      .map((name) => `${name}:${String(options[name])}`)
      .join(',')
    const textureKey = texture ? this.#textureKey(texture) : '-'
    return `${basic ? 'basic' : 'lambert'}|${color}|${textureKey}|${pixelArt ? 'pixel' : 'raw'}|${optionKey}`
  }

  #textureKey(texture: { uuid: any }) {
    if (typeof texture.uuid === 'string') return texture.uuid
    if (!this.textureIds.has(texture)) {
      this.textureIds.set(texture, this.nextTextureId++)
    }
    return `texture-${this.textureIds.get(texture)}`
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed material manager')
    }
  }
}
