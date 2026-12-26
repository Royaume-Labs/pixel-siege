/* The models of the arrival, with their clips: aircraft, soldiers and what they wear. */
import * as THREE from 'three'
import { PLAYER_DIMENSIONS } from '../entities/player/player-state.ts'
import type { SoldierLook } from '../data/wardrobe.ts'
import { heldWeapon } from './arm-weapon.ts'
import { ASSET_IDS } from './asset-registry.ts'
import type { ModelSource } from './model-factory.ts'
import { dressSoldier } from './soldier-look.ts'

/** Size of the soldier in the game against its export, 2.05 m tall. */
export const SOLDIER_SCALE = PLAYER_DIMENSIONS.height / 2.05
/** Seconds for the fall to leave the door behind. */
export const LEAVE = 1.2

export interface Model {
  root: THREE.Object3D
  mixer: THREE.AnimationMixer
  actions: Map<string, THREE.AnimationAction>
}

export interface Rig extends Model {
  current: THREE.AnimationAction | null
  chute: Model | null
  pack: THREE.Object3D | null
  goggles: THREE.Object3D | null
  head: THREE.Object3D | null
  tag: THREE.Sprite | null
  pistol: THREE.Object3D | null
  /** Last lateral place under the canopy, and when the turn started. */
  glide: {
    x: number
    turning: number
  } | null
  /** The look its meshes currently show. */
  worn?: SoldierLook
}

export interface Anchor {
  position: THREE.Vector3
  yaw: number
}

/** Set a clip at a time of its own: the same frame for the same instant. */
export function pose(
  target: {
    actions: Model['actions']
    current?: THREE.AnimationAction | null
  },
  name: string,
  time: number,
  loop: boolean,
) {
  const action = target.actions.get(name)

  if (!action) return

  if (target.current !== action) {
    target.current?.stop()
    action.play()
    target.current = action
  }

  const { duration } = action.getClip()
  action.time = loop ? ((time % duration) + duration) % duration : Math.min(Math.max(0, time), duration - 1e-4)
}

export const smooth = (t: number) => {
  const v = Math.min(1, Math.max(0, t))
  return v * v * (3 - 2 * v)
}

/** Loads them, and keeps what is to be released with the view. */
export class DropModels {
  readonly factory: ModelSource
  readonly owned: { dispose(): void }[] = []

  constructor(factory: ModelSource) {
    this.factory = factory
  }

  async model(id: string): Promise<Model> {
    const instance = await this.factory.create(id, { castShadow: false, receiveShadow: false })

    const mixer = new THREE.AnimationMixer(instance.object)
    this.owned.push({
      dispose: () => {
        mixer.stopAllAction()
        instance.dispose()
      },
    })
    return {
      root: instance.object,
      mixer,
      actions: new Map(
        (instance.animations ?? []).map((clip) => {
          const action = mixer.clipAction(clip)
          action.setLoop(THREE.LoopOnce, 1)
          action.clampWhenFinished = true
          return [clip.name, action]
        }),
      ),
    }
  }

  async rig(): Promise<Rig> {
    const soldier = await this.model(ASSET_IDS.PLAYER_SOLDIER!)

    const [pack, goggles, gun, chute] = await Promise.all([
      this.model(ASSET_IDS.DROP_PARACHUTE_PACK!),
      this.model(ASSET_IDS.DROP_NIGHT_VISION_GOGGLES!),
      heldWeapon('pistol', this.factory),
      this.model(ASSET_IDS.DROP_PARACHUTE!),
    ])

    const { root } = soldier
    await dressSoldier(root, {}, this.factory)
    root.updateMatrixWorld(true)
    // Authored over the soldier at rest: the bone takes them as they stand.
    const wear = (part: THREE.Object3D, bone: string) => {
      const target = root.getObjectByName(bone)

      if (!target) return

      root.add(part)
      part.updateMatrixWorld(true)
      target.attach(part)
    }
    wear(pack.root, 'torso')
    wear(goggles.root, 'head')

    if (gun) {
      root.getObjectByName('weapon_right')?.add(gun.object)
      this.owned.push(gun)
    }

    goggles.root.visible = false
    chute.root.visible = false
    root.add(chute.root)
    return {
      ...soldier,
      current: null,
      chute,
      pack: pack.root,
      goggles: goggles.root,
      head: root.getObjectByName('head') ?? null,
      tag: null,
      pistol: gun?.object ?? new THREE.Group(),
      glide: null,
    }
  }

  /** The name of a teammate, over their head. */
  nameTag(text: string): THREE.Sprite | null {
    if (typeof document === 'undefined') return null

    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 48
    const context = canvas.getContext('2d')

    if (!context) return null

    context.font = 'bold 32px sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.lineWidth = 6
    context.strokeStyle = '#000'
    context.fillStyle = '#fff'
    context.strokeText(text, 128, 24)
    context.fillText(text, 128, 24)
    const map = new THREE.CanvasTexture(canvas)
    const material = new THREE.SpriteMaterial({ map, depthTest: false })
    this.owned.push(map, material)
    const sprite = new THREE.Sprite(material)
    sprite.position.set(0, 2.45, 0)
    sprite.scale.set(1.1, 0.21, 1)
    return sprite
  }

  dispose() {
    for (const owned of this.owned.splice(0)) owned.dispose()
  }
}
