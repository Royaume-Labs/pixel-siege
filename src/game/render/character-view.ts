import * as THREE from 'three'
import { PLAYER_POSTURES } from '../core/constants.ts'
import { ASSET_IDS } from './asset-registry.ts'
import {
  createEquipmentInstances,
  RigEquipment,
} from './character-equipment-view.ts'
import { CHARACTER_REGIONS, CharacterRig } from './character-rig.ts'
import { Player } from '../entities/player/player.ts'

/**
 * Backward offset of the dedicated first-person body relative to the player
 * position, in metres. The legacy first-person camera stays at the player eye
 * (`feetY + 1.64`, on the player centre line); shifting the FPS body back by
 * this offset puts the model face (`z = -0.132` in model space) at the
 * camera, so the torso does not hide the legs and shoes when looking down.
 * Only the FPS representation is offset; the TPS representation stays on the
 * player position.
 */
export const CHARACTER_FPS_BACKWARD_OFFSET = 0.16

const WALK_SWING_AMPLITUDE = 0.8
const KNEE_BEND = 0.6
const LEAP_LEG_LEFT = -0.5
const LEAP_LEG_RIGHT = 0.4
const ROLL_DURATION = 0.6
const ROLL_PIVOT_HEIGHT = 0.55
const ROLL_HIP_DROP = 1.0

const CLIP_FADE = 0.15
/** Intention below this share of a direction does not pick a sideways gait. */
const STRAFE_THRESHOLD = 0.1

/**
 * Gait direction of a moving player, from its velocity in its own frame:
 * `forward`, `backward`, `left` or `right`. Forward wins on diagonals.
 */
function gaitDirection({ yaw }: Player, velocity: { x: any; z: any }) {
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  const forward = -velocity.x * sin - velocity.z * cos
  const right = velocity.x * cos - velocity.z * sin
  if (Math.abs(forward) >= Math.abs(right) - STRAFE_THRESHOLD) {
    return forward < 0 ? 'backward' : 'forward'
  }
  return right < 0 ? 'left' : 'right'
}

// Upright gaits run; sprinting forward swaps in `anim-sprint`.
const STANDING_GAITS = Object.freeze({
  forward: 'anim-run-forward',
  backward: 'anim-walk-backward',
  left: 'anim-run-strafe-left',
  right: 'anim-run-strafe-right',
})
const CROUCHED_GAITS = Object.freeze({
  forward: 'anim-crouch-walk',
  backward: 'anim-crouch-walk',
  left: 'anim-crouch-strafe-left',
  right: 'anim-crouch-strafe-right',
})
const PRONE_GAITS = Object.freeze({
  forward: 'anim-crawl-forward',
  backward: 'anim-crawl-backward',
  left: 'anim-crawl-strafe',
  right: 'anim-crawl-strafe',
})

/**
 * Clip the third-person representation plays for a player state.
 *
 * @param {import('../entities/player/player.ts').Player} player
 * @param {{ x: number, z: number }} [velocity] Ground velocity in m/s.
 * @returns {{ name: string, loop: boolean }}
 */
export function selectCharacterClip(player: import('../entities/player/player.ts').Player, velocity: { x: number; z: number } = { x: 0, z: 0 }): { name: string; loop: boolean } {
  const { posture, moving, grounded } = player
  const loop = (name: string) => ({ name, loop: true })
  const once = (name: string) => ({ name, loop: false })
  if (player.movement?.breach) return once('anim-door-breach')
  switch (posture) {
    case PLAYER_POSTURES.CROUCHED:
      return loop(
        moving
          ? CROUCHED_GAITS[gaitDirection(player, velocity)]
          : 'anim-idle-crouched',
      )
    case PLAYER_POSTURES.PRONE:
      return loop(
        moving
          ? PRONE_GAITS[gaitDirection(player, velocity)]
          : 'anim-idle-prone',
      )
    case PLAYER_POSTURES.SLIDING:
      return loop('anim-slide-glide')
    case PLAYER_POSTURES.ROLLING:
      return once('anim-roll-forward')
    default:
      if (!grounded) {
        return player.vy > 0
          ? loop('anim-jump-airborne')
          : once('anim-jump-descent')
      }
      if (!moving) return loop('anim-idle-breathing')
      {
        const gait = gaitDirection(player, velocity)
        return loop(
          gait === 'forward' && player.movement?.sprinting
            ? 'anim-sprint'
            : STANDING_GAITS[gait],
        )
      }
  }
}

const FPS_ARM_UPPER_PITCH = 0.9
const FPS_ARM_LOWER_PITCH = 0.6
const FPS_ARM_INWARD = 0.15

function setLegs(rig: { setBoneRotation: (arg0: string, arg1: number) => void }, upperPitch: number, lowerPitch = 0) {
  rig.setBoneRotation('leg_upper_left', upperPitch)
  rig.setBoneRotation('leg_upper_right', upperPitch)
  rig.setBoneRotation('leg_lower_left', lowerPitch)
  rig.setBoneRotation('leg_lower_right', lowerPitch)
}

function applyLocomotionPose(rig: { setBoneRotation: (arg0: string, arg1: number) => void }, player: { grounded: any; moving: any; walkPhase: number }) {
  if (!player.grounded) {
    rig.setBoneRotation('leg_upper_left', LEAP_LEG_LEFT)
    rig.setBoneRotation('leg_upper_right', LEAP_LEG_RIGHT)
    rig.setBoneRotation('leg_lower_left', -0.35)
    rig.setBoneRotation('leg_lower_right', -0.2)
    return
  }
  if (!player.moving) return
  const swing = Math.sin(player.walkPhase) * WALK_SWING_AMPLITUDE
  rig.setBoneRotation('leg_upper_left', swing)
  rig.setBoneRotation('leg_upper_right', -swing)
  rig.setBoneRotation('leg_lower_left', -Math.max(0, -swing) * KNEE_BEND)
  rig.setBoneRotation('leg_lower_right', -Math.max(0, swing) * KNEE_BEND)
}

function applyCrouchPose(rig: { setBoneOffset: (arg0: string, arg1: number, arg2: number, arg3: number) => void; setBoneRotation: (arg0: string, arg1: number) => void }) {
  rig.setBoneOffset('hips', 0, -0.32, 0)
  setLegs(rig, 1.1, -1.9)
  rig.setBoneRotation('spine', -0.25)
  rig.setBoneRotation('chest', -0.15)
  rig.setBoneRotation('neck', 0.2)
  rig.setBoneRotation('head', 0.15)
}

function applyPronePose(rig: { setBoneOffset: (arg0: string, arg1: number, arg2: number, arg3: number) => void; setBoneRotation: (arg0: string, arg1: number) => void }) {
  rig.setBoneOffset('root', 0, 0.176, 0)
  rig.setBoneRotation('root', -Math.PI / 2)
  rig.setBoneRotation('neck', 0.5)
  rig.setBoneRotation('head', 0.35)
  rig.setBoneRotation('leg_upper_left', -0.05)
  rig.setBoneRotation('leg_upper_right', -0.05)
}

function applySlidePose(rig: { setBoneOffset: (arg0: string, arg1: number, arg2: number, arg3: number) => void; setBoneRotation: (arg0: string, arg1: number) => void }) {
  rig.setBoneOffset('hips', 0, -0.55, 0)
  setLegs(rig, 1.35, -0.35)
  rig.setBoneRotation('spine', 0.35)
  rig.setBoneRotation('chest', 0.15)
  rig.setBoneRotation('neck', -0.3)
}

function applyRollPose(rig: { setBoneOffset: (arg0: string, arg1: number, arg2: number, arg3: number) => void; setBoneRotation: (arg0: string, arg1: number) => void }, rollAngle: any) {
  rig.setBoneOffset('root', 0, ROLL_PIVOT_HEIGHT, 0)
  rig.setBoneRotation('root', rollAngle)
  rig.setBoneOffset('hips', 0, -ROLL_HIP_DROP, 0)
  setLegs(rig, 1.7, -2.1)
  rig.setBoneRotation('spine', -0.6)
  rig.setBoneRotation('neck', -0.4)
}

function applyFirstPersonArms(rig: { setBoneRotation: (arg0: string, arg1: number, arg2: number | undefined, arg3: number | undefined) => void }) {
  rig.setBoneRotation('arm_upper_left', FPS_ARM_UPPER_PITCH, 0, FPS_ARM_INWARD)
  rig.setBoneRotation(
    'arm_upper_right',
    FPS_ARM_UPPER_PITCH,
    0,
    -FPS_ARM_INWARD,
  )
  rig.setBoneRotation('arm_lower_left', FPS_ARM_LOWER_PITCH)
  rig.setBoneRotation('arm_lower_right', FPS_ARM_LOWER_PITCH)
}

function applyFirstPersonPose(rig: { resetPose: () => void; setRegionVisible: (arg0: string, arg1: boolean) => void }, player: Player, rollAngle: any, armsVisible: any) {
  rig.resetPose()
  rig.setRegionVisible(CHARACTER_REGIONS.HEAD, false)
  rig.setRegionVisible(CHARACTER_REGIONS.ARMS, armsVisible)
  rig.setRegionVisible(CHARACTER_REGIONS.HANDS, armsVisible)

  switch (player.posture) {
    case PLAYER_POSTURES.CROUCHED:
      applyCrouchPose(rig)
      break
    case PLAYER_POSTURES.PRONE:
      applyPronePose(rig)
      break
    case PLAYER_POSTURES.SLIDING:
      applySlidePose(rig)
      break
    case PLAYER_POSTURES.ROLLING:
      applyRollPose(rig, rollAngle)
      break
    default:
      applyLocomotionPose(rig, player)
  }

  applyFirstPersonArms(rig)
}

/** Loader of the dyed hair bitmaps, registered by the composition root. */
export const createTextureLoader = () => new THREE.TextureLoader()

/** Copy of the model's hair material carrying another bitmap, same sampling. */
function dyedMaterial(material: { clone?: any; map?: any }, texture: { flipY: any; colorSpace: any; magFilter: any; minFilter: any; wrapS: any; wrapT: any; generateMipmaps: any; needsUpdate: boolean }) {
  const { map } = material
  texture.flipY = map.flipY
  texture.colorSpace = map.colorSpace
  texture.magFilter = map.magFilter
  texture.minFilter = map.minFilter
  texture.wrapS = map.wrapS
  texture.wrapT = map.wrapT
  texture.generateMipmaps = map.generateMipmaps
  texture.needsUpdate = true
  const dyed = material.clone()
  dyed.map = texture
  return dyed
}

/**
 * Renders one player character through two independent rig instances built
 * from the same character asset and driven by the same player state:
 *
 * - the first-person representation (own body, head region hidden, arms
 *   framed for the camera, anchored so the model face sits at the camera and
 *   the visible body stays readable when looking down);
 * - the third-person representation (complete model at the player position,
 *   including the head, used behind the shoulder camera and for other players).
 *
 * The third-person representation plays the exported clips chosen by
 * `selectCharacterClip`. The first-person one keeps procedural bone rotations,
 * which frame the arms and the body for the camera. The view only reads player
 * state and never writes it.
 */
export class PlayerCharacterView {
  declare group: any
  declare equipment: [any, any]
  declare thirdPerson: any
  declare disposed: any
  declare firstPerson: any
  declare loaded: any
  declare body: string
  declare loading: Promise<PlayerCharacterView>
  declare lastPosition: null
  declare equipmentRequest: number
  declare armsVisible: boolean
  declare rollAngle: number
  declare hairMaterial: null
  declare hairTextureId: string
  declare assetManager: { load: Function }
  declare modelId: string
  declare modelFactory: { create: Function }
  /**
   * @param {object} dependencies
   * @param {{ create: Function }} dependencies.modelFactory
   * @param {string} [dependencies.modelId]
   * @param {{ load: Function }} [dependencies.assetManager] Needed with a dye.
   * @param {string} [dependencies.hairTextureId] Dyed hair bitmap; the model
   *   keeps its own colour without it.
   */
  constructor({
    modelFactory,
    modelId = ASSET_IDS.CHARACTER_BASE,
    assetManager = null,
    hairTextureId = null,
  }: { modelFactory: { create: Function }; modelId?: string; assetManager?: { load: Function }; hairTextureId?: string } = {}) {
    if (!modelFactory || typeof modelFactory.create !== 'function') {
      throw new TypeError('PlayerCharacterView requires a model factory')
    }
    this.modelFactory = modelFactory
    this.modelId = modelId
    this.assetManager = assetManager
    this.hairTextureId = hairTextureId
    this.hairMaterial = null
    this.group = new THREE.Group()
    this.group.name = 'player-character'
    this.firstPerson = null
    this.thirdPerson = null
    this.loaded = false
    this.loading = null
    this.disposed = false
    this.rollAngle = 0
    this.armsVisible = true
    this.equipment = []
    this.equipmentRequest = 0
    this.lastPosition = null
  }

  /**
   * Instantiate the two representations from the cached character model.
   *
   * @returns {Promise<PlayerCharacterView>}
   */
  load(): Promise<PlayerCharacterView> {
    this.#assertNotDisposed()
    if (!this.loading) {
      this.loading = this.#createRigs()
    }
    return this.loading
  }

  async #createRigs() {
    const [fpsInstance, tpsInstance, hairTexture] = await Promise.all([
      this.modelFactory.create(this.modelId, { castShadow: true }),
      this.modelFactory.create(this.modelId, { castShadow: true }),
      this.hairTextureId ? this.assetManager.load(this.hairTextureId) : null,
    ])
    if (this.disposed) {
      fpsInstance.dispose()
      tpsInstance.dispose()
      return this
    }
    this.firstPerson = new CharacterRig(fpsInstance)
    this.thirdPerson = new CharacterRig(tpsInstance)
    this.group.add(this.firstPerson.root, this.thirdPerson.root)
    if (hairTexture) this.#dyeHair(hairTexture)
    this.loaded = true
    return this
  }

  // Instances share the cached materials: the dye goes on a copy of our own.
  #dyeHair(texture: any) {
    this.group.traverse((node: { material: { name: string } }) => {
      if (node.material?.name !== 'hair') return
      this.hairMaterial ??= dyedMaterial(node.material, texture)
      node.material = this.hairMaterial
    })
  }

  /**
   * Synchronise both representations with the player state.
   *
   * @param {number} dt Frame delta in seconds.
   * @param {import('../entities/player/player.ts').Player} player
   */
  update(dt: number, player: import('../entities/player/player.ts').Player) {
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

    if (player.posture === PLAYER_POSTURES.ROLLING) {
      this.rollAngle =
        (this.rollAngle + (Math.PI * 2 * dt) / ROLL_DURATION) % (Math.PI * 2)
    } else {
      this.rollAngle = 0
    }

    applyFirstPersonPose(fps, player, this.rollAngle, this.armsVisible)
    tps.setRegionVisible(CHARACTER_REGIONS.ARMS, this.armsVisible)
    tps.setRegionVisible(CHARACTER_REGIONS.HANDS, this.armsVisible)
    // No `resetPose` here: the mixer owns every bone of this rig.
    const { name, loop } = selectCharacterClip(
      player,
      this.#velocity(dt, player),
    )
    tps.playClip(name, { loop, fade: CLIP_FADE })

    this.equipment[0]?.update(true, this.armsVisible)
    this.equipment[1]?.update(false, true)

    fps.update(dt)
    tps.update(dt)
  }

  // The player keeps no horizontal velocity: read it from its displacement.
  #velocity(dt: number, { position }: any) {
    const last = this.lastPosition
    const velocity =
      last && dt > 0
        ? { x: (position.x - last.x) / dt, z: (position.z - last.z) / dt }
        : { x: 0, z: 0 }
    this.lastPosition = { x: position.x, z: position.z }
    return velocity
  }

  /**
   * Wear a list of equipment on both representations, replacing the previous
   * one. A later call supersedes a pending one.
   *
   * @param {readonly string[]} ids A valid combination of equipment ids.
   */
  async setEquipment(ids: readonly string[]) {
    const request = ++this.equipmentRequest
    await this.load()
    const rigs = [this.firstPerson, this.thirdPerson]
    const instances = await Promise.all(
      rigs.map(() =>
        createEquipmentInstances(this.modelFactory, ids, this.body),
      ),
    )
    if (this.disposed || request !== this.equipmentRequest) {
      for (const instance of instances.flat()) instance.dispose()
      return
    }
    for (const worn of this.equipment) worn.dispose()
    this.equipment = rigs.map(
      (rig, i) => new RigEquipment(rig, ids, instances[i]),
    )
  }

  /**
   * Show or hide the character own arms and hands. The rigged weapon view
   * ships its own arms and hands meshes driven by the weapon clips, so a
   * loaded weapon hides this view's arms to avoid doubled limbs.
   *
   * @param {boolean} visible
   */
  setArmsVisible(visible: boolean) {
    this.#assertNotDisposed()
    this.armsVisible = Boolean(visible)
  }

  /**
   * Detach the group and release both rig instances. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    for (const worn of this.equipment) worn.dispose()
    this.equipment = []
    this.firstPerson?.dispose()
    this.thirdPerson?.dispose()
    this.hairMaterial?.dispose()
    this.group.removeFromParent()
    this.firstPerson = null
    this.thirdPerson = null
    this.loaded = false
    this.disposed = true
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed character view')
    }
  }
}
