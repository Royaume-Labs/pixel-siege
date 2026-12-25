import * as THREE from 'three'
import { slideTurn } from './character-view.ts'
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
import { WeaponRecoil } from './weapon-recoil.ts'
import { WeaponSway } from './weapon-sway.ts'
import type { KickLook, ShotEffects } from '../data/shot-effects.ts'

/** Time to bring the weapon to the sights, that of the clip cross fade. */
const AIM_SECONDS = 0.12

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

// The fire clips throw the casing of the model metres away and bring it back;
// the shot effects eject real ones instead.
function hideModelCasing(root: THREE.Object3D) {
  root.traverse((child) => {
    if (child.name.endsWith('_ejected_casing')) child.visible = false
  })
}

/** Joints where the arms meet the torso, left then right. */
const SHOULDERS = ['arm_upper_left', 'arm_upper_right']
const GAP = new THREE.Vector3()
const JOINT = new THREE.Vector3()
/** Metres the dual pistols' left side is missing to mirror the right one. */
const OFF_HAND_SPREAD = 0.15
/** Metres from the right pistol to the left one, once spread. */
const OFF_HAND_GAP = 0.25 + OFF_HAND_SPREAD
/** Dual pistols kick straight back from the hand that fired. */
const AKIMBO_KICK = 1.6
/** In the space of the weapon, what is left of this belongs to the left gun. */
const OFF_HAND_EDGE = -0.125

/** The second gun of the dual pistols and the arms that carry both. */
interface Akimbo {
  offGun: THREE.Mesh[]
  offArm: THREE.Object3D
  mainArm: THREE.Object3D
  armZ: number
  geometries: THREE.BufferGeometry[]
}

// The model hangs both pistols from the right hand, in shared meshes, with the
// left one near the middle of the view. Each mesh is cut in two so that the
// left gun can sit on the left and kick on its own.
function splitAkimbo(root: THREE.Object3D): Akimbo | null {
  const weapon = root.getObjectByName('double-pistol-weapon')
  const offArm = root.getObjectByName('shoulder_left')
  const mainArm = root.getObjectByName('shoulder_right')
  if (!weapon || !offArm || !mainArm) return null
  offArm.position.x -= OFF_HAND_SPREAD
  const meshes: THREE.Mesh[] = []
  weapon.traverse((child) => {
    if ((child as THREE.Mesh).geometry) meshes.push(child as THREE.Mesh)
  })
  const akimbo: Akimbo = {
    offGun: [],
    offArm,
    mainArm,
    armZ: offArm.position.z,
    geometries: [],
  }
  for (const mesh of meshes) {
    // A part of several materials is a group holding its meshes.
    const part = mesh.parent === weapon ? mesh : mesh.parent!
    const at = mesh.geometry.getAttribute('position')
    const corners = mesh.geometry.index
    const sides: [number[], number[]] = [[], []]
    for (let i = 0; i < (corners ?? at).count; i += 3) {
      const triangle = [0, 1, 2].map((k) => corners?.getX(i + k) ?? i + k)
      const off = at.getX(triangle[0]!) + part.position.x < OFF_HAND_EDGE
      sides[off ? 1 : 0].push(...triangle)
    }
    const [main, off] = sides.map((index) => {
      // The model cache shares geometries: cut up copies.
      const geometry = mesh.geometry.clone()
      geometry.setIndex(index)
      akimbo.geometries.push(geometry)
      return geometry
    }) as [THREE.BufferGeometry, THREE.BufferGeometry]
    mesh.geometry = main
    const offAt = off.getAttribute('position')
    for (let i = 0; i < offAt.count; i++) {
      offAt.setX(i, offAt.getX(i) - OFF_HAND_SPREAD)
    }
    const second = new THREE.Mesh(off, mesh.material)
    second.castShadow = mesh.castShadow
    mesh.add(second)
    akimbo.offGun.push(second)
  }
  return akimbo
}

// The knife is held in the right hand alone: a swing would bring the idle left
// arm into the view as a floating stump.
function hideOffArm(root: THREE.Object3D) {
  if (!root.getObjectByName('knife-weapon')) return
  root.getObjectByName('shoulder_left')?.scale.setScalar(0)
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
  readonly #recoil = new WeaponRecoil()
  readonly #sway = new WeaponSway()
  /** Bolt moved last frame, and by how much, to put it back. */
  #bolt: { node: THREE.Object3D; offset: THREE.Vector3 } | null = null
  readonly #parts = new Map<string, THREE.Object3D | null>()
  /** Where the weapon in hand moves down the sights, on top of its clip. */
  aimOffset: ShotEffects['aim']
  #aimShare = 0
  /** By first-person weapon that holds a gun in each hand. */
  readonly #akimbo = new Map<THREE.Object3D, Akimbo>()
  /** The dual pistols take turns: whether the left one fired last. */
  #offHand = true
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
    hideModelCasing(fps.root)
    hideModelCasing(tps.root)
    const akimbo = splitAkimbo(fps.root)
    if (akimbo) this.#akimbo.set(fps.root, akimbo)
    hideOffArm(fps.root)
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

  /** A shot: the weapon comes back, its muzzle climbs and its bolt cycles. */
  kick(look: KickLook, aimed = false, side?: number, up?: number) {
    this.#offHand = !this.#offHand
    this.#recoil.kick(look, aimed, side, up)
  }

  /**
   * World position of a named part of the weapon in view (`muzzle`, `bolt`),
   * written into `out`; `null` when the model has none.
   */
  locate(part: string, out: THREE.Vector3): THREE.Vector3 | null {
    const rig = this.firstPerson?.root.visible
      ? this.firstPerson
      : this.thirdPerson
    if (!rig?.root.visible) return null
    const node = this.#part(rig.root, part)
    if (!node) return null
    node.updateWorldMatrix(true, false)
    const mesh = node as THREE.Mesh
    if (mesh.geometry) {
      mesh.geometry.boundingBox ?? mesh.geometry.computeBoundingBox()
      mesh.geometry.boundingBox!.getCenter(out)
    } else out.set(0, 0, 0)
    out.applyMatrix4(node.matrixWorld)
    if (this.#offHand && this.#akimbo.has(rig.root) && node.parent) {
      node.parent.worldToLocal(out).x -= OFF_HAND_GAP
      node.parent.localToWorld(out)
    }
    return out
  }

  // Only the gun that fired comes back; the other stays where it is held.
  #kickAkimbo(akimbo: Akimbo, back: number) {
    const push = back * AKIMBO_KICK
    const off = this.#offHand ? push : 0
    akimbo.offArm.position.z = akimbo.armZ + off
    akimbo.mainArm.position.z = akimbo.armZ + push - off
    // The left gun hangs from the right hand: take that move back off it.
    for (const mesh of akimbo.offGun) mesh.position.z = off - (push - off)
  }

  #part(root: THREE.Object3D, part: string) {
    const key = `${root.uuid}:${part}`
    let node = this.#parts.get(key)
    if (node === undefined) {
      node = null
      root.traverse((child) => {
        if (!node && child.name.endsWith(`_${part}`)) node = child
      })
      this.#parts.set(key, node)
    }
    return node
  }

  // The clips own the bolt: the offset of last frame comes off before them.
  #restoreBolt() {
    this.#bolt?.node.position.sub(this.#bolt.offset)
    this.#bolt = null
  }

  #pullBolt(yaw: number) {
    const travel = this.#recoil.bolt
    const rig = this.firstPerson?.root.visible
      ? this.firstPerson
      : this.thirdPerson
    const node = rig && this.#part(rig.root, 'bolt')
    if (!travel || !node?.parent) return
    node.parent.updateWorldMatrix(true, false)
    // Backwards along the barrel, in the space of the parent.
    const offset = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
      .applyQuaternion(
        node.parent.getWorldQuaternion(new THREE.Quaternion()).invert(),
      )
      .multiplyScalar(travel)
    node.position.add(offset)
    this.#bolt = { node, offset }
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

  // Follows the cross fade of the clips rather than snapping.
  #moveAim(dt: number, aiming: boolean) {
    const step = dt / AIM_SECONDS
    this.#aimShare = THREE.MathUtils.clamp(
      this.#aimShare + (aiming ? step : -step),
      0,
      1,
    )
    if (!this.aimOffset) return
    const [x, y, z] = this.aimOffset
    this.pivot.position.x += x * this.#aimShare
    this.pivot.position.y += y * this.#aimShare
    this.pivot.position.z += z * this.#aimShare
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
    body: THREE.Object3D | null = null,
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
    tps.root.position.copy(player.position as THREE.Vector3)
    tps.root.rotation.set(0, player.yaw + slideTurn(player.movement), 0)

    const state = resolveWeaponAnimationState(player, weaponState)
    this.state = state
    fps.play(state)
    tps.play(state)

    this.#restoreBolt()
    fps.update(dt)
    tps.update(dt)
    this.#moveSwing(dt)
    this.#moveAim(dt, state === 'ads')
    tps.root.rotation.x = -this.#pose.pitch * 0.4
    if (body && !firstPerson) this.#joinShoulders(tps.root, body)

    this.#recoil.update(dt)
    this.#sway.update(dt, player, state === 'ads')
    const sway = this.#sway
    this.pivot.position.x += sway.x
    this.pivot.position.y += sway.y
    this.pivot.rotation.x += sway.pitch
    this.pivot.rotation.y += sway.yaw
    this.pivot.rotation.z += sway.roll
    const { back, rise, turn, roll } = this.#recoil
    const akimbo = this.#akimbo.get(fps.root)
    if (akimbo) this.#kickAkimbo(akimbo, back)
    else {
      this.pivot.position.z += back
      this.pivot.rotation.x += rise
      this.pivot.rotation.y -= turn
      this.pivot.rotation.z += roll
    }
    // In third person the hands come back with it.
    tps.root.position.x += Math.sin(player.yaw) * back
    tps.root.position.z += Math.cos(player.yaw) * back
    // From the hip the fire clip cycles the bolt itself.
    if (state === 'ads') this.#pullBolt(player.yaw)
  }

  // The arms of the weapon are a rig of their own: the body leans, ducks and
  // bobs without them, and the look pitch turns them about the feet.
  #joinShoulders(arms: THREE.Object3D, body: THREE.Object3D) {
    // The off arm of the dual pistols is spread out: only the other one tells.
    const names = this.#akimbo.has(arms) ? SHOULDERS.slice(1) : SHOULDERS
    GAP.set(0, 0, 0)
    for (const name of names) {
      const own = arms.getObjectByName(name)
      // The soldier has one bone per upper arm: `arm_left`, `arm_right`.
      const worn =
        body.getObjectByName(name) ??
        body.getObjectByName(name.replace('_upper', ''))
      if (!own || !worn) return
      GAP.add(worn.getWorldPosition(JOINT))
      GAP.sub(own.getWorldPosition(JOINT))
    }
    arms.position.add(GAP.divideScalar(names.length))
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
    for (const { geometries } of this.#akimbo.values()) {
      for (const geometry of geometries) geometry.dispose()
    }
    this.#akimbo.clear()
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
