import * as THREE from 'three'
import { PLAYER_CONSTANTS } from '../core/constants.ts'
import { ASSET_IDS } from './asset-registry.ts'
import { CHARACTER_FPS_BACKWARD_OFFSET } from './character-view.ts'
import {
  WeaponAnimationPlayer,
  resolveWeaponAnimationState,
} from './weapon-animation.ts'

/**
 * Renders the equipped weapon of one player through two independent instances
 * of the same rigged weapon asset: the first-person representation playing
 * the `fp_*` clips and the third-person representation playing the `tp_*`
 * clips. Both instances carry the character arms and hands of the asset.
 *
 * The first-person representation hangs from an anchor that copies the camera,
 * so the arms keep their authored framing when looking up or down. Every
 * carried weapon is loaded once; `equip` only swaps which one shows.
 *
 * The view only reads player state and never writes it. It is optional: it is
 * built by the game when a weapon asset is equipped, and the character view
 * hides its own procedural arms while it is loaded.
 */
export class PlayerWeaponView {
  declare loaded: any
  declare group: any
  declare thirdPerson: any
  declare firstPerson: any
  declare modelId: any
  declare disposed: any
  declare state: any
  declare anchor: any
  declare rigs: any
  declare loading: Promise<PlayerWeaponView>
  declare modelIds: string[]
  declare modelFactory: { create: Function }
  /**
   * @param {object} dependencies
   * @param {{ create: Function }} dependencies.modelFactory
   * @param {string} [dependencies.modelId] Rigged weapon asset in hand.
   * @param {string[]} [dependencies.modelIds] Every carried weapon asset.
   */
  constructor({
    modelFactory,
    modelId = ASSET_IDS.WEAPON_ASSAULT_RIFLE,
    modelIds = [modelId],
  }: { modelFactory: { create: Function }; modelId?: string; modelIds?: string[] } = {}) {
    if (!modelFactory || typeof modelFactory.create !== 'function') {
      throw new TypeError('PlayerWeaponView requires a model factory')
    }
    this.modelFactory = modelFactory
    this.modelId = modelId
    this.modelIds = modelIds
    /** Loaded `{ fps, tps }` players by asset identifier. */
    this.rigs = new Map()
    this.group = new THREE.Group()
    this.group.name = 'player-weapon'
    this.anchor = new THREE.Group()
    this.anchor.name = 'first-person-anchor'
    this.group.add(this.anchor)
    this.firstPerson = null
    this.thirdPerson = null
    this.loaded = false
    this.loading = null
    this.disposed = false
    this.state = null
  }

  /**
   * Instantiate both representations from the cached weapon model.
   *
   * @returns {Promise<PlayerWeaponView>}
   */
  load(): Promise<PlayerWeaponView> {
    this.#assertNotDisposed()
    if (!this.loading) {
      this.loading = this.#createRigs()
    }
    return this.loading
  }

  async #createRigs() {
    const instances = await Promise.all(
      this.modelIds.flatMap((id: any) => [
        this.modelFactory.create(id, { castShadow: true }),
        this.modelFactory.create(id, { castShadow: true }),
      ]),
    )
    if (this.disposed) {
      for (const instance of instances) instance.dispose()
      return this
    }
    this.modelIds.forEach((id: any, index: number) => {
      const [fpsInstance, tpsInstance] = instances.slice(index * 2)
      const fps = new WeaponAnimationPlayer({
        instance: fpsInstance,
        firstPerson: true,
      })
      const tps = new WeaponAnimationPlayer({
        instance: tpsInstance,
        firstPerson: false,
      })
      // Model space: the camera sits at eye height, on the model face.
      fps.root.position.set(
        0,
        -PLAYER_CONSTANTS.EYE_HEIGHT,
        CHARACTER_FPS_BACKWARD_OFFSET,
      )
      this.anchor.add(fps.root)
      this.group.add(tps.root)
      fps.root.visible = tps.root.visible = false
      this.rigs.set(id, { fps, tps })
    })
    this.#show(this.modelId)
    this.loaded = true
    return this
  }

  /**
   * Take another carried weapon in hand, playing its draw animation.
   *
   * @param {string} modelId One of the constructor `modelIds`.
   */
  equip(modelId: string) {
    this.#assertNotDisposed()
    if (modelId === this.modelId) return
    this.modelId = modelId
    // ponytail: only the starting weapons are preloaded; pickups will need
    // to load their model here.
    if (!this.loaded || !this.rigs.has(modelId)) return
    this.#show(modelId)
    this.playAction('equip')
  }

  #show(modelId: any) {
    if (this.firstPerson) {
      this.firstPerson.root.visible = false
      this.thirdPerson.root.visible = false
    }
    const { fps, tps } = this.rigs.get(modelId)
    this.firstPerson = fps
    this.thirdPerson = tps
  }

  /**
   * Trigger a one-shot action (`fire`, `reload`, `inspect`, `equip`,
   * `unequip`) on both representations.
   *
   * @param {string} action
   */
  playAction(action: string) {
    this.#assertNotDisposed()
    if (!this.loaded) return
    this.firstPerson.playAction(action)
    this.thirdPerson.playAction(action)
  }

  /**
   * Synchronise both representations with the player state.
   *
   * @param {number} dt Frame delta in seconds.
   * @param {import('../entities/player/player.ts').Player} player
   * @param {object} [weaponState] Weapon runtime flags read by
   *   `resolveWeaponAnimationState` (`action`, `aiming`, `sprinting`).
   * @param {THREE.Object3D} [camera] Camera the first-person arms follow.
   */
  update(dt: number, player: import('../entities/player/player.ts').Player, weaponState: object = {}, camera: THREE.Object3D = null) {
    this.#assertNotDisposed()
    if (!this.loaded || !player) return

    const firstPerson = player.isFirstPersonView()
    const fps = this.firstPerson
    const tps = this.thirdPerson

    fps.root.visible = firstPerson
    tps.root.visible = !firstPerson

    if (camera) {
      this.anchor.position.copy(camera.position)
      this.anchor.quaternion.copy(camera.quaternion)
    }
    tps.root.position.set(
      player.position.x,
      player.position.y,
      player.position.z,
    )
    tps.root.rotation.set(0, player.yaw, 0)

    const state = resolveWeaponAnimationState(player, weaponState)
    this.state = state
    fps.play(state)
    tps.play(state)

    fps.update(dt)
    tps.update(dt)
  }

  /**
   * Detach the group and release both instances. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    for (const { fps, tps } of this.rigs.values()) {
      for (const rig of [fps, tps]) {
        rig.dispose()
        rig.instance.dispose()
      }
    }
    this.rigs.clear()
    this.group.removeFromParent()
    this.firstPerson = null
    this.thirdPerson = null
    this.loaded = false
    this.disposed = true
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed weapon view')
    }
  }
}
