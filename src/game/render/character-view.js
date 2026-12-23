import * as THREE from 'three'
import { PLAYER_POSTURES } from '../core/constants.js'
import { ASSET_IDS } from './asset-registry.js'
import {
  createEquipmentInstances,
  RigEquipment,
} from './character-equipment-view.js'
import { CHARACTER_REGIONS, CharacterRig } from './character-rig.js'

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
const TPS_ARM_SWING = 0.5
const LEAP_LEG_LEFT = -0.5
const LEAP_LEG_RIGHT = 0.4
const ROLL_DURATION = 0.6
const ROLL_PIVOT_HEIGHT = 0.55
const ROLL_HIP_DROP = 1.0

const FPS_ARM_UPPER_PITCH = 0.9
const FPS_ARM_LOWER_PITCH = 0.6
const FPS_ARM_INWARD = 0.15

function setLegs(rig, upperPitch, lowerPitch = 0) {
  rig.setBoneRotation('leg_upper_left', upperPitch)
  rig.setBoneRotation('leg_upper_right', upperPitch)
  rig.setBoneRotation('leg_lower_left', lowerPitch)
  rig.setBoneRotation('leg_lower_right', lowerPitch)
}

function setArms(rig, upperPitch, lowerPitch = 0) {
  rig.setBoneRotation('arm_upper_left', upperPitch)
  rig.setBoneRotation('arm_upper_right', upperPitch)
  rig.setBoneRotation('arm_lower_left', lowerPitch)
  rig.setBoneRotation('arm_lower_right', lowerPitch)
}

function applyLocomotionPose(rig, player, firstPerson) {
  if (!player.grounded) {
    rig.setBoneRotation('leg_upper_left', LEAP_LEG_LEFT)
    rig.setBoneRotation('leg_upper_right', LEAP_LEG_RIGHT)
    rig.setBoneRotation('leg_lower_left', -0.35)
    rig.setBoneRotation('leg_lower_right', -0.2)
    if (!firstPerson) setArms(rig, -0.3, 0.2)
    return
  }
  if (!player.moving) return
  const swing = Math.sin(player.walkPhase) * WALK_SWING_AMPLITUDE
  rig.setBoneRotation('leg_upper_left', swing)
  rig.setBoneRotation('leg_upper_right', -swing)
  rig.setBoneRotation('leg_lower_left', -Math.max(0, -swing) * KNEE_BEND)
  rig.setBoneRotation('leg_lower_right', -Math.max(0, swing) * KNEE_BEND)
  if (!firstPerson) {
    rig.setBoneRotation('arm_upper_left', -swing * TPS_ARM_SWING)
    rig.setBoneRotation('arm_upper_right', swing * TPS_ARM_SWING)
  }
}

function applyCrouchPose(rig, firstPerson) {
  rig.setBoneOffset('hips', 0, -0.32, 0)
  setLegs(rig, 1.1, -1.9)
  rig.setBoneRotation('spine', -0.25)
  rig.setBoneRotation('chest', -0.15)
  rig.setBoneRotation('neck', 0.2)
  rig.setBoneRotation('head', 0.15)
  if (!firstPerson) setArms(rig, 0.5, 0.5)
}

function applyPronePose(rig) {
  rig.setBoneOffset('root', 0, 0.176, 0)
  rig.setBoneRotation('root', -Math.PI / 2)
  rig.setBoneRotation('neck', 0.5)
  rig.setBoneRotation('head', 0.35)
  rig.setBoneRotation('leg_upper_left', -0.05)
  rig.setBoneRotation('leg_upper_right', -0.05)
}

function applySlidePose(rig, firstPerson) {
  rig.setBoneOffset('hips', 0, -0.55, 0)
  setLegs(rig, 1.35, -0.35)
  rig.setBoneRotation('spine', 0.35)
  rig.setBoneRotation('chest', 0.15)
  rig.setBoneRotation('neck', -0.3)
  if (!firstPerson) setArms(rig, -0.5, 0.3)
}

function applyRollPose(rig, rollAngle, firstPerson) {
  rig.setBoneOffset('root', 0, ROLL_PIVOT_HEIGHT, 0)
  rig.setBoneRotation('root', rollAngle)
  rig.setBoneOffset('hips', 0, -ROLL_HIP_DROP, 0)
  setLegs(rig, 1.7, -2.1)
  rig.setBoneRotation('spine', -0.6)
  rig.setBoneRotation('neck', -0.4)
  if (!firstPerson) setArms(rig, 1.0, 1.3)
}

function applyFirstPersonArms(rig) {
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

function applyPose(rig, player, firstPerson, rollAngle, armsVisible) {
  rig.resetPose()
  rig.setRegionVisible(CHARACTER_REGIONS.HEAD, !firstPerson)
  rig.setRegionVisible(CHARACTER_REGIONS.ARMS, armsVisible)
  rig.setRegionVisible(CHARACTER_REGIONS.HANDS, armsVisible)

  switch (player.posture) {
    case PLAYER_POSTURES.CROUCHED:
      applyCrouchPose(rig, firstPerson)
      break
    case PLAYER_POSTURES.PRONE:
      applyPronePose(rig)
      break
    case PLAYER_POSTURES.SLIDING:
      applySlidePose(rig, firstPerson)
      break
    case PLAYER_POSTURES.ROLLING:
      applyRollPose(rig, rollAngle, firstPerson)
      break
    default:
      applyLocomotionPose(rig, player, firstPerson)
  }

  if (firstPerson) {
    applyFirstPersonArms(rig)
  }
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
 * Locomotion and posture poses are procedural bone rotations until the
 * animation clips of section 16 of the character catalogue are produced; the
 * hand pose clips already exported with the rig stay available through
 * `CharacterRig.playClip`. The view only reads player state and never writes it.
 */
export class PlayerCharacterView {
  /**
   * @param {object} dependencies
   * @param {{ create: Function }} dependencies.modelFactory
   * @param {string} [dependencies.modelId]
   */
  constructor({ modelFactory, modelId = ASSET_IDS.CHARACTER_BASE } = {}) {
    if (!modelFactory || typeof modelFactory.create !== 'function') {
      throw new TypeError('PlayerCharacterView requires a model factory')
    }
    this.modelFactory = modelFactory
    this.modelId = modelId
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
  }

  /**
   * Instantiate the two representations from the cached character model.
   *
   * @returns {Promise<PlayerCharacterView>}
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
    this.firstPerson = new CharacterRig(fpsInstance)
    this.thirdPerson = new CharacterRig(tpsInstance)
    this.group.add(this.firstPerson.root, this.thirdPerson.root)
    this.loaded = true
    return this
  }

  /**
   * Synchronise both representations with the player state.
   *
   * @param {number} dt Frame delta in seconds.
   * @param {import('../entities/player/player.js').Player} player
   */
  update(dt, player) {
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

    applyPose(fps, player, true, this.rollAngle, this.armsVisible)
    applyPose(tps, player, false, this.rollAngle, this.armsVisible)

    this.equipment[0]?.update(true, this.armsVisible)
    this.equipment[1]?.update(false, true)

    fps.update(dt)
    tps.update(dt)
  }

  /**
   * Wear a list of equipment on both representations, replacing the previous
   * one. A later call supersedes a pending one.
   *
   * @param {readonly string[]} ids A valid combination of equipment ids.
   */
  async setEquipment(ids) {
    const request = ++this.equipmentRequest
    await this.load()
    const rigs = [this.firstPerson, this.thirdPerson]
    const instances = await Promise.all(
      rigs.map(() => createEquipmentInstances(this.modelFactory, ids)),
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
  setArmsVisible(visible) {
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
