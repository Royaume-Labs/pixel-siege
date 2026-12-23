import { ASSET_TYPES, DEFAULT_ASSET_BASE_PATH } from './asset-registry.ts'

const ABSOLUTE_PATH = /^[a-z][a-z0-9+.-]*:/i

/**
 * Resolve an asset path against a base path. Absolute URLs and paths starting
 * with a slash are returned untouched.
 *
 * @param {string} path Relative or absolute asset path.
 * @param {string} [basePath]
 * @returns {string}
 */
export function resolveAssetPath(path: string, basePath: string = DEFAULT_ASSET_BASE_PATH): string {
  if (typeof path !== 'string' || path.length === 0) {
    throw new TypeError('Asset path must be a non-empty string')
  }
  if (ABSOLUTE_PATH.test(path) || path.startsWith('/')) return path

  const prefix = basePath.endsWith('/') ? basePath : `${basePath}/`
  return `${prefix}${path.replace(/^\/+/, '')}`
}

/**
 * Registry, asynchronous loader and cache for external assets.
 *
 * The manager never creates a global singleton: one instance is owned by the
 * composition root. Each registered identifier maps to one path and one asset
 * type; the manager resolves the path, prevents duplicate simultaneous loads
 * of the same identifier, caches the loaded resource and releases it on
 * `unload()` or `dispose()`.
 *
 * A loader is an object exposing `load(url)` or `loadAsync(url)` returning a
 * promise of the loaded resource.
 */
export class AssetManager {
  declare loaders: any
  declare disposed: any
  declare pending: any
  declare cache: any
  declare basePath: string | undefined
  declare registry: any
  /**
   * @param {object} [options]
   * @param {string} [options.basePath] Base path used for relative asset paths.
   * @param {Record<string, object>} [options.loaders] Loaders keyed by asset type.
   */
  constructor({ basePath = DEFAULT_ASSET_BASE_PATH, loaders = {} }: { basePath?: string; loaders?: Record<string, object> } = {}) {
    this.basePath = basePath
    this.loaders = new Map(Object.entries(loaders))
    this.registry = new Map()
    this.cache = new Map()
    this.pending = new Map()
    this.disposed = false
  }

  /**
   * Register an asset identifier with its path and type.
   *
   * @param {string} id Stable asset identifier (for example `ASSET_IDS.PLAYER_MODEL`).
   * @param {string} path Path relative to the base path, or absolute path/URL.
   * @param {object} [options]
   * @param {string} [options.type] One of `ASSET_TYPES`.
   * @returns {string} The identifier.
   */
  register(id: string, path: string, { type = ASSET_TYPES.MODEL }: { type?: string } = {}): string {
    this.#assertNotDisposed()
    if (typeof id !== 'string' || id.length === 0) {
      throw new TypeError('Asset identifier must be a non-empty string')
    }
    if (this.registry.has(id)) {
      throw new Error(`Asset "${id}" is already registered`)
    }

    const resolvedPath = resolveAssetPath(path, this.basePath)
    this.registry.set(id, Object.freeze({ id, path: resolvedPath, type }))
    return id
  }

  /**
   * Remove an asset registration and release its cached resource.
   *
   * @param {string} id
   * @returns {boolean} `true` when the identifier was registered.
   */
  unregister(id: string): boolean {
    this.#assertNotDisposed()
    if (!this.registry.has(id)) return false
    this.unload(id)
    this.registry.delete(id)
    return true
  }

  /**
   * Register or replace the loader used for an asset type.
   *
   * @param {string} type One of `ASSET_TYPES`.
   * @param {{ load?: (url: string) => Promise<unknown>, loadAsync?: (url: string) => Promise<unknown> }} loader
   */
  setLoader(type: string, loader: { load?: (url: string) => Promise<unknown>; loadAsync?: (url: string) => Promise<unknown> }) {
    this.#assertNotDisposed()
    if (
      !loader ||
      (typeof loader.load !== 'function' &&
        typeof loader.loadAsync !== 'function')
    ) {
      throw new TypeError(
        `Loader for asset type "${type}" must expose load(url) or loadAsync(url)`,
      )
    }
    this.loaders.set(type, loader)
  }

  /**
   * Whether an identifier is registered.
   *
   * @param {string} id
   * @returns {boolean}
   */
  has(id: string): boolean {
    return this.registry.has(id)
  }

  /**
   * Registered asset identifiers.
   *
   * @returns {string[]}
   */
  ids(): string[] {
    return [...this.registry.keys()]
  }

  /**
   * Resolved path of a registered asset.
   *
   * @param {string} id
   * @returns {string}
   */
  getPath(id: string): string {
    const entry = this.registry.get(id)
    if (!entry) {
      throw new Error(`Unknown asset id: "${id}"`)
    }
    return entry.path
  }

  /**
   * Resolve an arbitrary path against the configured base path.
   *
   * @param {string} path
   * @returns {string}
   */
  resolvePath(path: string): string {
    return resolveAssetPath(path, this.basePath)
  }

  /**
   * Whether an asset is currently cached.
   *
   * @param {string} id
   * @returns {boolean}
   */
  isLoaded(id: string): boolean {
    return this.cache.has(id)
  }

  /**
   * Whether a load for this asset is currently in flight.
   *
   * @param {string} id
   * @returns {boolean}
   */
  isLoading(id: string): boolean {
    return this.pending.has(id)
  }

  /**
   * Loaded resource of an asset, or `undefined` when not loaded.
   *
   * @param {string} id
   * @returns {unknown}
   */
  get(id: string): unknown {
    return this.cache.get(id)
  }

  /**
   * Load an asset asynchronously.
   *
   * A cached resource is returned immediately. While a load is in flight, the
   * same promise is returned to every caller so the loader runs only once.
   * Failures reject with an explicit error and leave the asset loadable again.
   *
   * @param {string} id
   * @returns {Promise<unknown>}
   */
  load(id: string): Promise<unknown> {
    if (this.disposed) {
      return Promise.reject(new Error('Cannot use a disposed asset manager'))
    }
    const entry = this.registry.get(id)
    if (!entry) {
      return Promise.reject(new Error(`Unknown asset id: "${id}"`))
    }
    if (this.cache.has(id)) {
      return Promise.resolve(this.cache.get(id))
    }
    if (this.pending.has(id)) {
      return this.pending.get(id)
    }

    const pending = this.#loadEntry(entry).then(
      (asset) => {
        this.pending.delete(id)
        if (this.disposed) {
          disposeResource(asset)
          return asset
        }
        this.cache.set(id, asset)
        return asset
      },
      (error) => {
        this.pending.delete(id)
        throw error
      },
    )
    this.pending.set(id, pending)
    return pending
  }

  /**
   * Load several assets at once, preserving the identifier order.
   *
   * @param {string[]} ids
   * @returns {Promise<unknown[]>}
   */
  loadAll(ids: string[]): Promise<unknown[]> {
    return Promise.all(ids.map((id) => this.load(id)))
  }

  /**
   * Release a cached resource without removing its registration.
   *
   * @param {string} id
   * @returns {boolean} `true` when a cached resource was released.
   */
  unload(id: string): boolean {
    if (!this.cache.has(id)) return false
    const asset = this.cache.get(id)
    this.cache.delete(id)
    disposeResource(asset)
    return true
  }

  /**
   * Release every cached resource, clear registrations and make the manager
   * unusable. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    for (const asset of this.cache.values()) {
      disposeResource(asset)
    }
    this.cache.clear()
    this.pending.clear()
    this.registry.clear()
    this.loaders.clear()
    this.disposed = true
  }

  async #loadEntry(entry: { type: any; id: any; path: any }) {
    const loader = this.loaders.get(entry.type)
    if (!loader) {
      throw new Error(
        `No loader registered for asset type "${entry.type}" (asset "${entry.id}")`,
      )
    }

    try {
      // `loadAsync` first: Three.js loaders expose a callback-based `load`
      // that returns synchronously, so calling it without `onLoad` would
      // resolve with an unfinished resource.
      if (typeof loader.loadAsync === 'function') {
        return await loader.loadAsync(entry.path)
      }
      if (typeof loader.load === 'function') {
        return await loader.load(entry.path)
      }
      throw new Error(
        `Loader for asset type "${entry.type}" has no load method`,
      )
    } catch (cause) {
      const detail = cause?.message ?? String(cause)
      throw new Error(
        `Failed to load asset "${entry.id}" from "${entry.path}": ${detail}`,
        { cause },
      )
    }
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed asset manager')
    }
  }
}

function disposeResource(asset: { dispose: () => void; scene: { traverse: (arg0: (node: any) => void) => void } }) {
  if (!asset || typeof asset !== 'object') return
  if (typeof asset.dispose === 'function') {
    asset.dispose()
    return
  }
  // A loaded glTF resource is a plain `{ scene, animations }` object: release
  // the geometries, materials and textures it owns, once every instance that
  // shares them is gone.
  if (typeof asset.scene?.traverse !== 'function') return
  const materials = new Set()
  asset.scene.traverse((node: { geometry: { dispose: () => void }; material: any }) => {
    node.geometry?.dispose()
    const material = node.material
    if (Array.isArray(material))
      material.forEach((entry) => materials.add(entry))
    else if (material) materials.add(material)
  })
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value?.isTexture) value.dispose()
    }
    material.dispose()
  }
}
