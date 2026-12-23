import * as THREE from 'three'
import { ASSET_IDS } from './asset-registry.js'
import { CHARACTER_FPS_BACKWARD_OFFSET } from './character-view.js'
import {
  WeaponAnimationPlayer,
  resolveWeaponAnimationState,
} from './weapon-animation.js'

/**
 * Renders the equipped weapon of one player through two independent instances
 * of the same rigged weapon asset: the first-person representation playing
 * the `fp_*` clips and the third-person representation playing the `tp_*`
 * clips. Both instances carry the character arms and hands of the asset.
 *
 * The view only reads player state and never writes it. It is optional: it is
 * built by the game when a weapon asset is equipped, and the character view
 * hides its own procedural arms while it is loaded.
 */
export class PlayerWeaponView {
  /**
   * @param {object} dependencies
   * @param {{ create: Function }} dependencies.modelFactory
   * @param {string} [dependencies.modelId] Rigged weapon asset identifier.
   */
  constructor({ modelFactory, modelId = ASSET_IDS.WEAPON_ASSAULT_RIFLE } = {}) {
    if (!modelFactory || typeof modelFactory.create !== 'function') {
      throw new TypeError('PlayerWeaponView requires a model factory')
    }
    this.modelFactory = modelFactory
    this.modelId = modelId
    this.group = new THREE.Group()
    this.group.name = 'player-weapon'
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
  load() {
    this.#assertNotDisposed()
    if (!this.loading) {
      this.loading = this.#createRigs()
    }
    return this.loading
  }

  async #createRigs() {
    const [fpsInstance, tpsInstance] = await Promise.all([
      this.modelFactory.create(this.modelId, { castShadow: true }),
      this.modelFactory.create(this.modelId, { castShadow: true }),
    ])
    if (this.disposed) {
      fpsInstance.dispose()
      tpsInstance.dispose()
      return this
    }
    this.firstPerson = new WeaponAnimationPlayer({
      instance: fpsInstance,
      firstPerson: true,
    })
    this.thirdPerson = new WeaponAnimationPlayer({
      instance: tpsInstance,
      firstPerson: false,
    })
    this.group.add(this.firstPerson.root, this.thirdPerson.root)
    this.loaded = true
    return this
  }

  /**
   * Trigger a one-shot action (`fire`, `reload`, `inspect`, `equip`,
   * `unequip`) on both representations.
   *
   * @param {string} action
   */
  playAction(action) {
    this.#assertNotDisposed()
    if (!this.loaded) return
    this.firstPerson.playAction(action)
    this.thirdPerson.playAction(action)
  }

  /**
   * Synchronise both representations with the player state.
   *
   * @param {number} dt Frame delta in seconds.
   * @param {import('../entities/player/player.js').Player} player
   * @param {object} [weaponState] Weapon runtime flags read by
   *   `resolveWeaponAnimationState` (`action`, `aiming`, `sprinting`).
   */
  update(dt, player, weaponState = {}) {
    this.#assertNotDisposed()
    if (!this.loaded || !player) return

    const firstPerson = player.isFirstPersonView()
    const fps = this.firstPerson
    const tps = this.thirdPerson

    fps.root.visible = firstPerson
    tps.root.visible = !firstPerson

    const forwardX = -Math.sin(player.yaw)
    const forwardZ = -Math.cos(player.yaw)
    fps.root.position.set(
      player.position.x - forwardX * CHARACTER_FPS_BACKWARD_OFFSET,
      player.position.y,
      player.position.z - forwardZ * CHARACTER_FPS_BACKWARD_OFFSET,
    )
    fps.root.rotation.set(0, player.yaw, 0)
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
    this.firstPerson?.dispose()
    this.thirdPerson?.dispose()
    this.firstPerson?.instance.dispose()
    this.thirdPerson?.instance.dispose()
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
