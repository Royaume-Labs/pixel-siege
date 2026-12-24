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
 */
export function shadeHex(hex: number, factor: number): number {
  const color = new THREE.Color(hex)
  color.multiplyScalar(factor)
  return color.getHex()
}

export interface MaterialOptions extends Omit<
  THREE.MeshLambertMaterialParameters,
  'color' | 'map'
> {
  /** Produce a `MeshBasicMaterial` (emissive parts). */
  basic?: boolean
  /** Texture assigned as `map`. */
  texture?: THREE.Texture | null
  /** Apply pixel-art texture filtering. */
  pixelArt?: boolean
  /** Optional texture repeat `[x, y]`. */
  repeat?: number[]
}

export type CachedMaterial = THREE.MeshBasicMaterial | THREE.MeshLambertMaterial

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
  declare disposed: boolean
  declare textureIds: WeakMap<object, number>
  declare cache: Map<string, CachedMaterial>
  declare nextTextureId: number
  constructor() {
    this.cache = new Map()
    this.textureIds = new WeakMap()
    this.nextTextureId = 1
    this.disposed = false
  }

  /**
   * Number of cached materials.
   */
  get size(): number {
    return this.cache.size
  }

  /**
   * Return a cached or newly created material for the given colour and
   * options. `basic` produces a `MeshBasicMaterial` (used for emissive parts),
   * otherwise a `MeshLambertMaterial` like the legacy `MAT(hex, opts)`.
   *
   * @param color Hex colour.
   */
  getMaterial(color: number, options: MaterialOptions = {}): CachedMaterial {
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
    const params: THREE.MeshLambertMaterialParameters = {
      ...materialOptions,
      color,
    }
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
   * @param color Hex colour.
   */
  getEmissive(color: number): THREE.MeshBasicMaterial {
    this.#assertNotDisposed()
    if (!Number.isFinite(color)) {
      throw new TypeError('Emissive color must be a numeric hex value')
    }
    const key = `emissive:${color}`
    const cached = this.cache.get(key)
    if (cached) return cached as THREE.MeshBasicMaterial

    const material = new THREE.MeshBasicMaterial({ color })
    this.cache.set(key, material)
    return material
  }

  /**
   * Configure a texture for pixel art: nearest magnification, mipmapped
   * linear minification, repeated wrapping and sRGB colour space, preserving
   * the legacy ground texture settings.
   */
  configurePixelTexture(
    texture: THREE.Texture,
    { repeat }: { repeat?: number[] } = {},
  ): THREE.Texture {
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

  #buildKey(
    color: number,
    basic: boolean,
    texture: THREE.Texture | null,
    options: Record<string, unknown>,
    pixelArt: boolean,
  ) {
    const optionKey = Object.keys(options)
      .sort()
      .map((name) => `${name}:${String(options[name])}`)
      .join(',')
    const textureKey = texture ? this.#textureKey(texture) : '-'
    return `${basic ? 'basic' : 'lambert'}|${color}|${textureKey}|${pixelArt ? 'pixel' : 'raw'}|${optionKey}`
  }

  #textureKey(texture: { uuid?: unknown }) {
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
