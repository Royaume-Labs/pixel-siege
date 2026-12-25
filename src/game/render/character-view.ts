import * as THREE from 'three'
import { PLAYER_POSTURES } from '../core/constants.ts'
import { ASSET_IDS } from './asset-registry.ts'
import {
  applyCamo,
  createEquipmentInstances,
  dressArms,
  retextured,
  RigEquipment,
} from './character-equipment-view.ts'
import { getCharacterEquipment } from '../data/character-equipment.ts'
import { CHARACTER_REGIONS, CharacterRig } from './character-rig.ts'
import type { Player } from '../entities/player/player.ts'
import type { AssetManager } from './asset-manager.ts'
import type { ModelSource } from './model-factory.ts'

export interface PlayerCharacterViewOptions {
  modelFactory: ModelSource
  modelId?: string
  /** Needed with a dye. */
  assetManager?: Pick<AssetManager, 'load'> | null
  /** Dyed hair bitmap; the model keeps its own colour without it. */
  hairTextureId?: string | null
  /** Body the equipment is fitted to. */
  body?: string
}

/** The player state clip selection reads. */
export type CharacterClipState = Pick<
  Player,
  'posture' | 'moving' | 'grounded' | 'vy' | 'yaw'
> &
  Partial<Pick<Player, 'alive' | 'hurtT' | 'landingTimer' | 'gesture'>> & {
    movement?: {
      breach?: unknown
      sprinting?: boolean
      evade?: { kind: string; time: number; duration: number } | null
    } | null
  }

/** Body turn towards the side of a slide, in radians. */
export const SLIDE_TURN = 1.25
/** Share of a slide spent turning into it, and out of it. */
const SLIDE_TURN_SHARE = 1 / 6

/** Heading offset of the third-person body during a side slide. */
export function slideTurn(evade: CharacterClipState['movement']) {
  const slide = evade?.evade
  // Only the side slides turn the body: the other goes where it looks.
  if (!slide?.kind.startsWith('slide-')) return 0
  const progress = slide.time / slide.duration
  const ease = Math.min(
    1,
    progress / SLIDE_TURN_SHARE,
    (1 - progress) / SLIDE_TURN_SHARE,
  )
  return (slide.kind === 'slide-left' ? 1 : -1) * SLIDE_TURN * ease
}

/** A material with the hair bitmap slot. */
type HairMaterial = THREE.Material & { map?: THREE.Texture | null }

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

const CLIP_FADE = 0.15
/** Radians per second past which a standing body steps round. */
const TURN_SPEED = 2
/** Clip leading from a stance to another, by `from>to`. */
const STANCE_CHANGES: Readonly<Record<string, string>> = {
  'standing>crouched': 'anim-stand-to-crouch',
  'crouched>standing': 'anim-crouch-to-stand',
  'crouched>prone': 'anim-crouch-to-prone',
  'prone>crouched': 'anim-prone-to-crouch',
  'standing>prone': 'anim-stand-to-prone',
  'prone>standing': 'anim-prone-to-stand',
  'dead>standing': 'anim-get-up',
}
/** Intention below this share of a direction does not pick a sideways gait. */
const STRAFE_THRESHOLD = 0.1

/**
 * Gait direction of a moving player, from its velocity in its own frame:
 * `forward`, `backward`, `left` or `right`. Forward wins on diagonals.
 */
function gaitDirection(
  { yaw }: Pick<Player, 'yaw'>,
  velocity: { x: number; z: number },
) {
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
 * @param [velocity] Ground velocity in m/s.
 */
export function selectCharacterClip(
  player: CharacterClipState,
  velocity: { x: number; z: number } = { x: 0, z: 0 },
): { name: string; loop: boolean } {
  const { posture, moving, grounded } = player
  const loop = (name: string) => ({ name, loop: true })
  const once = (name: string) => ({ name, loop: false })
  if (player.alive === false) return once('anim-fall-backward')
  if (player.movement?.breach) return once('anim-door-breach')
  const evade = player.movement?.evade?.kind
  if (evade) {
    return evade.startsWith('roll')
      ? once(`anim-${evade}`)
      : loop('anim-slide-glide')
  }
  // Standing still, what happens to the body shows before its idle.
  if (!moving && grounded && posture === PLAYER_POSTURES.STANDING) {
    if (player.gesture) return once(player.gesture.clip)
    if ((player.hurtT ?? 0) > 0) return once('anim-impact-reaction')
    if ((player.landingTimer ?? 0) > 0) return once('anim-jump-landing')
  }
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

function setLegs(rig: CharacterRig, upperPitch: number, lowerPitch = 0) {
  rig.setBoneRotation('leg_upper_left', upperPitch)
  rig.setBoneRotation('leg_upper_right', upperPitch)
  rig.setBoneRotation('leg_lower_left', lowerPitch)
  rig.setBoneRotation('leg_lower_right', lowerPitch)
}

/** Stances whose first-person legs play the exported clips. */
function walksOnClips(player: Player): boolean {
  return (
    player.alive &&
    !player.movement.evade &&
    (player.posture === PLAYER_POSTURES.STANDING ||
      player.posture === PLAYER_POSTURES.CROUCHED)
  )
}

/** Bones the first-person view still poses by hand while the legs play. */
const UPPER_BONES = ['root', 'spine', 'chest', 'neck', 'head']

function applyUpperPose(rig: CharacterRig, crouched: boolean) {
  for (const name of UPPER_BONES) rig.setBoneRotation(name, 0)
  // Lying down and rolling turn the whole body.
  rig.setBoneOffset('root', 0, 0, 0)
  if (!crouched) return
  rig.setBoneRotation('spine', -0.25)
  rig.setBoneRotation('chest', -0.15)
  rig.setBoneRotation('neck', 0.2)
  rig.setBoneRotation('head', 0.15)
}

/** How far into a slide the body is: down fast, up at the end. */
function slideDepth({ time, duration }: { time: number; duration: number }) {
  const progress = time / duration
  return Math.min(1, progress * 7, (1 - progress) * 4)
}

/** Share of the third-person body turn the first-person legs take. */
const FPS_SLIDE_TURN_SHARE = 0.35

/** Legs shot out ahead, high enough to be seen over the bottom of the view. */
function applySlideLegs(rig: CharacterRig, depth: number, time: number) {
  const shake = Math.sin(time * 38) * 0.015 * depth
  rig.setBoneOffset('hips', 0, -0.32 - 0.1 * depth + shake, -0.25 * depth)
  rig.setBoneRotation('leg_upper_left', 1.1 + 0.55 * depth + shake)
  rig.setBoneRotation('leg_lower_left', -1.5 + 1.4 * depth)
  // The trailing leg stays folded under the other one.
  rig.setBoneRotation('leg_upper_right', 1.1 + 0.3 * depth, 0, 0.12 * depth)
  rig.setBoneRotation('leg_lower_right', -1.5 + 0.7 * depth)
}

/** Legs thrown over the view in the middle of a roll, then tucked back. */
function applyRollLegs(rig: CharacterRig, progress: number) {
  const arc = Math.sin(progress * Math.PI)
  const scissor = Math.sin(progress * Math.PI * 2) * 0.2
  rig.setBoneOffset('hips', 0, -0.62 + 0.12 * arc, -0.45 * arc)
  rig.setBoneRotation('leg_upper_left', 1.1 + 0.7 * arc + scissor)
  rig.setBoneRotation('leg_upper_right', 1.1 + 0.7 * arc - scissor)
  rig.setBoneRotation('leg_lower_left', -1.6 + 1.3 * arc)
  rig.setBoneRotation('leg_lower_right', -1.6 + 1.3 * arc)
}

function applyFirstPersonArms(rig: CharacterRig) {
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

function applyFirstPersonPose(
  rig: CharacterRig,
  player: Player,
  armsVisible: boolean,
  clip: { name: string; loop: boolean },
) {
  rig.setRegionVisible(CHARACTER_REGIONS.HEAD, false)
  rig.setRegionVisible(CHARACTER_REGIONS.ARMS, armsVisible)
  rig.setRegionVisible(CHARACTER_REGIONS.HANDS, armsVisible)

  const evade = player.alive ? player.movement.evade : null
  // Only the legs are framed by a roll or a slide: the chest, and all it
  // wears, would fill the lowered camera.
  rig.getBone('spine')!.scale.setScalar(evade ? 0 : 1)

  if (walksOnClips(player)) {
    rig.playClip(rig.legsOf(clip.name), { loop: clip.loop, fade: CLIP_FADE })
    applyUpperPose(rig, player.posture === PLAYER_POSTURES.CROUCHED)
  } else {
    // The mixer lets go of the bones before they are posed by hand.
    rig.stopClip()
    rig.resetPose()
    if (evade?.kind.startsWith('roll')) {
      applyRollLegs(rig, evade.time / evade.duration)
    } else if (evade) {
      applySlideLegs(rig, slideDepth(evade), evade.time)
    }
  }

  applyFirstPersonArms(rig)
}

/** Loader of the dyed hair bitmaps, registered by the composition root. */
export const createTextureLoader = () => new THREE.TextureLoader()

/** Copy of the model's hair material carrying another bitmap, same sampling. */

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
 * `selectCharacterClip`. The first-person one takes its standing and crouched
 * legs from the same clips; the rest is posed by hand, framed for the camera. The view only reads player
 * state and never writes it.
 */
export class PlayerCharacterView {
  #stance: { posture: string; yaw: number } | null = null
  #leading: string | null = null
  #leadingLeft = 0
  declare group: THREE.Group
  declare equipment: RigEquipment[]
  declare thirdPerson: CharacterRig | null
  declare disposed: boolean
  declare firstPerson: CharacterRig | null
  declare loaded: boolean
  declare body: string | undefined
  declare loading: Promise<PlayerCharacterView> | null
  declare lastPosition: { x: number; z: number } | null
  declare equipmentRequest: number
  /** What `setEquipment` last mounted. */
  declare worn: { ids: readonly string[]; camo: string }
  /** Nothing threatens: between two waves. */
  declare relaxed: boolean
  declare armsVisible: boolean
  declare hairMaterial: THREE.Material | null
  declare hairTextureId: string | null
  declare assetManager: Pick<AssetManager, 'load'> | null
  declare modelId: string
  declare modelFactory: ModelSource
  constructor(
    {
      modelFactory,
      modelId = ASSET_IDS.CHARACTER_BASE,
      assetManager = null,
      hairTextureId = null,
      body,
    }: PlayerCharacterViewOptions = {} as PlayerCharacterViewOptions,
  ) {
    if (!modelFactory || typeof modelFactory.create !== 'function') {
      throw new TypeError('PlayerCharacterView requires a model factory')
    }
    this.modelFactory = modelFactory
    this.modelId = modelId
    this.body = body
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
    this.armsVisible = true
    this.equipment = []
    this.equipmentRequest = 0
    this.worn = { ids: [], camo: '' }
    this.relaxed = false
    this.lastPosition = null
  }

  /**
   * Instantiate the two representations from the cached character model.
   *
   * @returns The view itself.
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
      this.hairTextureId ? this.assetManager!.load(this.hairTextureId) : null,
    ])
    if (this.disposed) {
      fpsInstance.dispose()
      tpsInstance.dispose()
      return this
    }
    this.firstPerson = new CharacterRig(fpsInstance)
    this.thirdPerson = new CharacterRig(tpsInstance)
    this.group.add(this.firstPerson.root, this.thirdPerson.root)
    if (hairTexture) this.#dyeHair(hairTexture as THREE.Texture)
    this.loaded = true
    return this
  }

  // Instances share the cached materials: the dye goes on a copy of our own.
  #dyeHair(texture: THREE.Texture) {
    this.group.traverse((node) => {
      const mesh = node as THREE.Mesh<THREE.BufferGeometry, HairMaterial>
      if (mesh.material?.name !== 'hair') return
      this.hairMaterial ??= retextured(mesh.material, texture)
      mesh.material = this.hairMaterial
    })
  }

  /**
   * Synchronise both representations with the player state.
   *
   * @param dt Frame delta in seconds.
   */
  update(dt: number, player: Player) {
    this.#assertNotDisposed()
    if (!this.loaded || !player) return

    const firstPerson = player.isFirstPersonView()
    const fps = this.firstPerson!
    const tps = this.thirdPerson!

    // Lying down, the whole body is behind the eyes.
    fps.root.visible = firstPerson && player.posture !== PLAYER_POSTURES.PRONE
    tps.root.visible = !firstPerson

    const forwardX = -Math.sin(player.yaw)
    const forwardZ = -Math.cos(player.yaw)
    fps.root.position.set(
      player.position.x - forwardX * CHARACTER_FPS_BACKWARD_OFFSET,
      player.position.y,
      player.position.z - forwardZ * CHARACTER_FPS_BACKWARD_OFFSET,
    )
    fps.root.rotation.set(
      0,
      player.yaw + slideTurn(player.movement) * FPS_SLIDE_TURN_SHARE,
      0,
    )

    tps.root.position.set(
      player.position.x,
      player.position.y,
      player.position.z,
    )
    tps.root.rotation.set(0, player.yaw + slideTurn(player.movement), 0)

    tps.setRegionVisible(CHARACTER_REGIONS.ARMS, this.armsVisible)
    tps.setRegionVisible(CHARACTER_REGIONS.HANDS, this.armsVisible)
    // No `resetPose` here: the mixer owns every bone of this rig.
    const velocity = this.#velocity(dt, player)
    const { name, loop } =
      this.#transition(dt, player) ?? selectCharacterClip(player, velocity)
    const action = tps.playClip(name, { loop, fade: CLIP_FADE })
    applyFirstPersonPose(fps, player, this.armsVisible, {
      name,
      loop,
    })
    // A roll clip is stretched or squeezed to the length of the roll.
    const evade = player.movement.evade
    if (evade?.kind.startsWith('roll')) {
      action.timeScale = action.getClip().duration / evade.duration
    }

    for (const worn of this.equipment) worn.relax(this.relaxed)
    this.equipment[0]?.update(true, this.armsVisible)
    this.equipment[1]?.update(false, this.armsVisible)

    fps.update(dt)
    tps.update(dt)
  }

  /**
   * Clip that leads from one stance to the next, or gets up, or turns on the
   * spot; `null` when the steady clip of the state applies.
   */
  #transition(dt: number, player: Player) {
    const previous = this.#stance
    const posture = player.alive ? player.posture : 'dead'
    const turned = previous
      ? Math.atan2(
          Math.sin(player.yaw - previous.yaw),
          Math.cos(player.yaw - previous.yaw),
        )
      : 0
    this.#stance = { posture, yaw: player.yaw }
    if (previous && previous.posture !== posture) {
      this.#leading = STANCE_CHANGES[`${previous.posture}>${posture}`] ?? null
      this.#leadingLeft = this.#leading
        ? this.thirdPerson!.getClipDuration(this.#leading)
        : 0
    }
    this.#leadingLeft -= dt
    if (!player.alive || player.moving || !player.grounded) return null
    if (player.movement.evade) return null
    if (this.#leading && this.#leadingLeft > 0) {
      return { name: this.#leading, loop: false }
    }
    const turning =
      posture === PLAYER_POSTURES.STANDING &&
      !player.gesture &&
      dt > 0 &&
      Math.abs(turned) / dt > TURN_SPEED
    return turning ? { name: 'anim-turn-in-place', loop: true } : null
  }

  // The player keeps no horizontal velocity: read it from its displacement.
  #velocity(dt: number, { position }: Player) {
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
   * @param ids A valid combination of equipment ids.
   * @param [camo] Texture variant of the pieces that have one.
   */
  async setEquipment(ids: readonly string[], camo = '') {
    const request = ++this.equipmentRequest
    await this.load()
    const rigs = [this.firstPerson!, this.thirdPerson!]
    const instances = await Promise.all(
      rigs.map(() => this.#instances(ids, camo)),
    )
    if (this.disposed || request !== this.equipmentRequest) {
      for (const instance of instances.flat()) instance.dispose()
      return
    }
    for (const worn of this.equipment) worn.dispose()
    this.equipment = rigs.map(
      (rig, i) => new RigEquipment(rig, ids, instances[i]),
    )
    this.worn = { ids, camo }
  }

  /** Put the arm pieces of what is worn on the arms of a weapon model. */
  async dressArms(arms: THREE.Object3D, firstPerson = false) {
    const { ids, camo } = this.worn
    const instances = await this.#instances(ids, camo)
    return dressArms(this.firstPerson!, arms, ids, instances, firstPerson)
  }

  async #instances(ids: readonly string[], camo: string) {
    const instances = await createEquipmentInstances(
      this.modelFactory,
      ids,
      this.body,
    )
    await Promise.all(
      ids.map(async (id, i) => {
        const variant = getCharacterEquipment(id).variants.find(
          (entry) => entry.id === camo,
        )
        if (!variant || !this.assetManager) return
        const texture = await this.assetManager.load(`CAMO_${id}_${camo}`)
        const [material] = Object.keys(variant.textures)
        const copies = applyCamo(
          instances[i],
          material,
          texture as THREE.Texture,
        )
        const { dispose } = instances[i]
        instances[i].dispose = () => {
          for (const copy of copies) copy.dispose()
          dispose.call(instances[i])
        }
      }),
    )
    return instances
  }

  /**
   * Show or hide the character own arms and hands. The rigged weapon view
   * ships its own arms and hands meshes driven by the weapon clips, so a
   * loaded weapon hides this view's arms to avoid doubled limbs.
   *
   * @param visible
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
