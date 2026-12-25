import * as THREE from 'three'
import { SLIDE_TURN, slideTurn } from './character-view.ts'
import { PLAYER_CONSTANTS } from '../core/constants.ts'
import { HAND_ITEM_ASSETS } from '../data/weapon-models.ts'
import { ASSET_IDS } from './asset-registry.ts'
import { CHARACTER_FPS_BACKWARD_OFFSET } from './character-view.ts'
import {
  WeaponAnimationPlayer,
  resolveWeaponAnimationState,
  type WeaponAnimationState,
  type WeaponRuntimeState,
} from './weapon-animation.ts'
import type { ModelInstance, ModelSource } from './model-factory.ts'
import type { Player } from '../entities/player/player.ts'
import {
  SWING_SECONDS,
  swingPose,
  type KnifeAttack,
  type SwingPose,
} from './knife-swing.ts'

export interface PlayerWeaponViewOptions {
  modelFactory: ModelSource
  /** Rigged weapon asset in hand. */
  modelId?: string
  /** Every carried weapon asset. */
  modelIds?: string[]
}

/** Both representations of one carried weapon. */
export interface WeaponRigPair {
  fps: WeaponAnimationPlayer<ModelInstance>
  tps: WeaponAnimationPlayer<ModelInstance>
}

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
/** Puts clothes on the arms under `root`; `dispose` takes them off. */
export type ArmsDresser = (
  root: THREE.Object3D,
  firstPerson: boolean,
) => Promise<{ dispose(): void }>

/** First-person framing of a thrown item, so that it shows past the glove. */
const HAND_ITEM = {
  scale: 1.35,
  /** Metres added to the arms, in camera space. */
  arms: new THREE.Vector3(-0.02, 0.04, 0),
  /** Metres added to the item, in hand space. */
  item: new THREE.Vector3(-0.04, -0.06, 0),
}

/** Enlarges and shifts the item held by `root`, without touching its clips. */
function presentHandItem(root: THREE.Object3D): void {
  let item: THREE.Object3D | undefined
  root.traverse((node) => {
    if (!item && node.name.endsWith('-weapon')) item = node
  })
  if (!item?.parent) return
  const holder = new THREE.Group()
  holder.scale.setScalar(HAND_ITEM.scale)
  holder.position
    .copy(item.position)
    .multiplyScalar(1 - HAND_ITEM.scale)
    .add(HAND_ITEM.item)
  item.parent.add(holder)
  holder.add(item)
}

/** Metres the hands of the sliding body sit under those of a standing one. */
const SLIDE_DROP = 0.55

export class PlayerWeaponView {
  declare loaded: boolean
  declare group: THREE.Group
  declare thirdPerson: WeaponAnimationPlayer<ModelInstance> | null
  declare firstPerson: WeaponAnimationPlayer<ModelInstance> | null
  declare modelId: string | null
  declare disposed: boolean
  declare state: WeaponAnimationState | null
  declare anchor: THREE.Group
  /** Turns the first-person arms around the camera during a knife hit. */
  declare pivot: THREE.Group
  #swing: { attack: KnifeAttack; step: number; time: number } | null = null
  #pose: SwingPose = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0 }
  declare rigs: Map<string, WeaponRigPair>
  declare loading: Promise<PlayerWeaponView> | null
  declare modelIds: string[]
  declare modelFactory: ModelSource
  declare dresser: ArmsDresser | null
  declare clothes: { dispose(): void }[]
  declare outfit: number
  constructor(
    {
      modelFactory,
      modelId = ASSET_IDS.WEAPON_ASSAULT_RIFLE,
      modelIds = [modelId],
    }: PlayerWeaponViewOptions = {} as PlayerWeaponViewOptions,
  ) {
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
    this.pivot = new THREE.Group()
    this.anchor.add(this.pivot)
    this.firstPerson = null
    this.thirdPerson = null
    this.loaded = false
    this.loading = null
    this.disposed = false
    this.state = null
    this.dresser = null
    this.clothes = []
    this.outfit = 0
  }

  /** Clothe the arms of every weapon, those loaded later included. */
  async dress(dresser: ArmsDresser) {
    this.#assertNotDisposed()
    this.dresser = dresser
    this.outfit++
    for (const worn of this.clothes.splice(0)) worn.dispose()
    await Promise.all(
      [...this.rigs.values()].map((pair) => this.#dressPair(pair)),
    )
  }

  async #dressPair({ fps, tps }: WeaponRigPair) {
    const { dresser, outfit } = this
    if (!dresser) return
    const worn = await Promise.all([
      dresser(fps.root, true),
      dresser(tps.root, false),
    ])
    if (this.disposed || outfit !== this.outfit) {
      for (const piece of worn) piece.dispose()
      return
    }
    this.clothes.push(...worn)
  }

  /**
   * Instantiate both representations from the cached weapon model.
   *
   * @returns The view itself.
   */
  load(): Promise<PlayerWeaponView> {
    this.#assertNotDisposed()
    if (!this.loading) {
      this.loading = this.#createRigs()
    }
    return this.loading
  }

  async #createRigs() {
    await Promise.all(this.modelIds.map((id) => this.#addRig(id)))
    if (this.disposed) return this
    this.loaded = true
    this.#show(this.modelId)
    return this
  }

  async #addRig(id: string) {
    const [fpsInstance, tpsInstance] = await Promise.all([
      this.modelFactory.create(id, { castShadow: true }),
      this.modelFactory.create(id, { castShadow: true }),
    ])
    if (this.disposed || this.rigs.has(id)) {
      fpsInstance.dispose()
      tpsInstance.dispose()
      return
    }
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
    if (HAND_ITEM_ASSETS.has(id)) {
      fps.root.position.add(HAND_ITEM.arms)
      presentHandItem(fps.root)
    }
    this.pivot.add(fps.root)
    this.group.add(tps.root)
    fps.root.visible = tps.root.visible = false
    this.rigs.set(id, { fps, tps })
    await this.#dressPair({ fps, tps })
  }

  /**
   * Take another weapon in hand, playing its draw animation; a weapon picked
   * up during the run is loaded here. `null` empties the hands.
   */
  equip(modelId: string | null) {
    this.#assertNotDisposed()
    if (modelId === this.modelId) return
    this.modelId = modelId
    if (!this.loaded) return
    this.#show(modelId)
    if (modelId === null) return
    if (this.rigs.has(modelId)) {
      this.playAction('equip')
      return
    }
    this.#addRig(modelId)
      .then(() => {
        if (this.disposed || this.modelId !== modelId) return
        this.#show(modelId)
        this.playAction('equip')
      })
      .catch((error: unknown) => console.error('Cannot load a weapon', error))
  }

  #show(modelId: string | null) {
    if (this.firstPerson) {
      this.firstPerson.root.visible = false
      this.thirdPerson!.root.visible = false
    }
    const rig = modelId === null ? undefined : this.rigs.get(modelId)
    this.firstPerson = rig?.fps ?? null
    this.thirdPerson = rig?.tps ?? null
  }

  /**
   * Trigger a one-shot action (`fire`, `reload`, `inspect`, `equip`,
   * `unequip`) on both representations.
   *
   * @param action
   */
  playAction(action: string) {
    this.#assertNotDisposed()
    this.firstPerson?.playAction(action)
    this.thirdPerson?.playAction(action)
  }

  /** One hit of a knife attack; `step` is its rank within the attack. */
  swing(attack: KnifeAttack, step: number) {
    this.#assertNotDisposed()
    this.#swing = { attack, step, time: 0 }
  }

  #moveSwing(dt: number) {
    const swing = this.#swing
    if (swing) swing.time += dt
    const done = !swing || swing.time >= SWING_SECONDS[swing.attack]
    if (done) this.#swing = null
    const { x, y, z, pitch, yaw, roll } = swingPose(
      swing?.attack ?? 'stab',
      swing?.step ?? 0,
      done ? 1 : swing.time / SWING_SECONDS[swing.attack],
      this.#pose,
    )
    this.pivot.position.set(x, y, z)
    this.pivot.rotation.set(pitch, yaw, roll)
  }

  /**
   * Synchronise both representations with the player state.
   *
   * @param dt Frame delta in seconds.
   * @param player
   * @param [weaponState] Weapon runtime flags read by
   *   `resolveWeaponAnimationState` (`action`, `aiming`, `sprinting`).
   * @param [camera] Camera the first-person arms follow.
   */
  update(
    dt: number,
    player: Player,
    weaponState: WeaponRuntimeState = {},
    camera: THREE.Object3D | null = null,
  ) {
    this.#assertNotDisposed()
    if (!this.loaded || !this.firstPerson || !player) return

    const firstPerson = player.isFirstPersonView()
    const fps = this.firstPerson!
    const tps = this.thirdPerson!

    fps.root.visible = firstPerson
    // No hand holds it out while the body is curled into a roll.
    const evade = player.movement.evade
    tps.root.visible = !firstPerson && !evade?.kind.startsWith('roll')

    if (camera) {
      this.anchor.position.copy(camera.position)
      this.anchor.quaternion.copy(camera.quaternion)
    }
    tps.root.position.set(
      player.position.x,
      // It follows the hands down and round during a side slide.
      player.position.y -
        Math.abs(slideTurn(player.movement) / SLIDE_TURN) * SLIDE_DROP,
      player.position.z,
    )
    tps.root.rotation.set(0, player.yaw + slideTurn(player.movement), 0)

    const state = resolveWeaponAnimationState(player, weaponState)
    this.state = state
    fps.play(state)
    tps.play(state)

    fps.update(dt)
    tps.update(dt)
    this.#moveSwing(dt)
    tps.root.rotation.x = -this.#pose.pitch * 0.4
  }

  /**
   * Detach the group and release both instances. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    for (const worn of this.clothes.splice(0)) worn.dispose()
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
