/*
 * The player character: the soldier model and its own clips, seen whole in
 * third person and from the hips down in first person. Read-only over the
 * player.
 */
import * as THREE from 'three'

import { PLAYER_POSTURES } from '../core/constants.ts'
import { PLAYER_DIMENSIONS } from '../entities/player/player-state.ts'
import { ASSET_IDS } from './asset-registry.ts'
import { selectCharacterClip, slideTurn } from './character-view.ts'
import { dressSoldier } from './soldier-look.ts'
import type { SoldierLook } from '../data/wardrobe.ts'
import type { Player } from '../entities/player/player.ts'
import type { ModelSource } from './model-factory.ts'

/** Height of the model as exported, in metres. */
const MODEL_HEIGHT = 2.05
const SCALE = PLAYER_DIMENSIONS.height / MODEL_HEIGHT
/** The first-person body stands back, so the hips do not fill the view. */
const FPS_BACKWARD_OFFSET = 0.16
const FADE = 0.15

/** Soldier clip standing for each state clip of the game. */
export const SOLDIER_CLIPS: Readonly<Record<string, string>> = Object.freeze({
  'anim-idle-breathing': 'idle',
  'anim-idle-crouched': 'crouch_idle',
  'anim-idle-prone': 'downed',
  'anim-turn-in-place': 'walk',
  'anim-run-forward': 'run',
  'anim-sprint': 'sprint',
  'anim-walk-backward': 'walk_backward',
  'anim-run-strafe-left': 'strafe_left',
  'anim-run-strafe-right': 'strafe_right',
  'anim-crouch-walk': 'crouch_walk',
  'anim-crouch-strafe-left': 'crouch_walk',
  'anim-crouch-strafe-right': 'crouch_walk',
  'anim-crawl-forward': 'crawl',
  'anim-crawl-backward': 'crawl',
  'anim-crawl-strafe': 'crawl',
  'anim-jump-airborne': 'jump',
  'anim-jump-descent': 'fall',
  'anim-jump-landing': 'land',
  'anim-roll-forward': 'roll',
  'anim-roll-backward': 'roll',
  'anim-slide-glide': 'slide',
  'anim-door-breach': 'kick',
  'anim-impact-reaction': 'hit_front',
  'anim-fall-backward': 'death_backward',
  'anim-gesture-fist-bump': 'salute',
  'anim-gesture-middle-finger': 'dance',
})

interface Body {
  root: THREE.Object3D
  mixer: THREE.AnimationMixer
  actions: Map<string, THREE.AnimationAction>
  current: THREE.AnimationAction | null
  dispose(): void
}

function play(body: Body, name: string, loop: boolean) {
  const next = body.actions.get(name)
  if (!next || next === body.current) return next ?? null
  body.current?.fadeOut(FADE)
  next.reset()
  next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1)
  next.clampWhenFinished = !loop
  next.fadeIn(FADE).play()
  body.current = next
  return next
}

export class SoldierView {
  readonly group = new THREE.Group()
  firstPerson: Body | null = null
  thirdPerson: Body | null = null
  loaded = false
  /** Read by the run between two waves: the soldier has no such pose. */
  relaxed = false
  /** The look its models were last dressed with. */
  #worn: SoldierLook
  armsVisible = true
  disposed = false
  #modelFactory: ModelSource
  #loading: Promise<this> | null = null
  #last: { x: number; z: number } | null = null

  constructor({
    modelFactory,
    look = {},
  }: {
    modelFactory: ModelSource
    look?: SoldierLook
  }) {
    this.#worn = look
    this.#modelFactory = modelFactory
    this.group.name = 'player-character'
  }

  load() {
    this.#loading ??= this.#create()
    return this.#loading
  }

  async #create() {
    const bodies = await Promise.all([this.#body(), this.#body()])
    if (this.disposed) {
      for (const body of bodies) body.dispose()
      return this
    }
    ;[this.firstPerson, this.thirdPerson] = bodies
    // Only the legs of the own body are framed.
    const torso = this.firstPerson.root.getObjectByName('torso')
    if (torso) torso.visible = false
    this.group.add(this.firstPerson.root, this.thirdPerson.root)
    this.loaded = true
    return this
  }

  async #body(): Promise<Body> {
    const instance = await this.#modelFactory.create(ASSET_IDS.PLAYER_SOLDIER, {
      castShadow: true,
    })
    const root = instance.object
    root.scale.setScalar(SCALE)
    await dressSoldier(root, this.#worn, this.#modelFactory, {
      castShadow: true,
    })
    const mixer = new THREE.AnimationMixer(root)
    return {
      root,
      mixer,
      actions: new Map(
        (instance.animations ?? []).map((clip) => [
          clip.name,
          mixer.clipAction(clip),
        ]),
      ),
      current: null,
      dispose: () => {
        mixer.stopAllAction()
        instance.dispose()
      },
    }
  }

  update(dt: number, player: Player) {
    if (!this.loaded || !player) return
    const fps = this.firstPerson!
    const tps = this.thirdPerson!
    if (player.look !== this.#worn) {
      this.#worn = player.look
      for (const body of [fps, tps]) {
        dressSoldier(body.root, player.look, this.#modelFactory, {
          castShadow: true,
        }).catch((error: unknown) => console.warn('Cannot dress', error))
      }
    }
    const firstPerson = player.isFirstPersonView()
    fps.root.visible = firstPerson && player.posture !== PLAYER_POSTURES.PRONE
    tps.root.visible = !firstPerson

    const { x, y, z } = player.position
    const yaw = player.yaw + slideTurn(player.movement)
    fps.root.position.set(
      x + Math.sin(player.yaw) * FPS_BACKWARD_OFFSET,
      y,
      z + Math.cos(player.yaw) * FPS_BACKWARD_OFFSET,
    )
    fps.root.rotation.set(0, yaw, 0)
    tps.root.position.set(x, y, z)
    tps.root.rotation.set(0, yaw, 0)

    const last = this.#last
    const velocity =
      last && dt > 0
        ? { x: (x - last.x) / dt, z: (z - last.z) / dt }
        : { x: 0, z: 0 }
    this.#last = { x, z }

    const state = selectCharacterClip(player, velocity)
    const name = SOLDIER_CLIPS[state.name] ?? 'idle'
    const evade = player.movement.evade
    // The weapon brings its own arms; a roll puts it away.
    const rolling = evade?.kind.startsWith('roll') ?? false
    for (const body of [fps, tps]) {
      const action = play(body, name, state.loop)
      // A roll lasts as long as the game says.
      if (action && rolling) {
        action.timeScale = action.getClip().duration / evade!.duration
      }
      body.mixer.update(dt)
    }
    for (const arm of ['arm_left', 'arm_right']) {
      const node = tps.root.getObjectByName(arm)
      if (node) node.visible = this.armsVisible || rolling || !player.alive
    }
  }

  /** The soldier wears what it was modelled with. */
  setEquipment(_ids: readonly string[], _camo = '') {
    return this.load().then(() => undefined)
  }

  setArmsVisible(visible: boolean) {
    this.armsVisible = visible
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.loaded = false
    this.firstPerson?.dispose()
    this.thirdPerson?.dispose()
    this.firstPerson = this.thirdPerson = null
    this.group.removeFromParent()
  }
}
