/*
 * The player character: the soldier model and its own clips, seen whole in
 * third person and from the hips down in first person. A weapon in hand takes
 * the upper body: its clip plays over the legs of the walk or the run.
 * Read-only over the player.
 */
import * as THREE from "three"

import { PLAYER_POSTURES } from "@/game/core/constants"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import { ASSET_IDS } from "@/game/render/asset-registry"
import { ArmAnimator, ArmLayer, clipsByName, type ArmPose } from "@/game/render/arm-clips"
import { weaponBone, type HeldModel } from "@/game/render/arm-weapon"
import { loadFailed, type LoadFailures } from "@/game/render/failed-load"
import { SOLDIER_CLIPS, selectCharacterClip, slideTurn } from "@/game/render/soldier-clips"
import { dressSoldier } from "@/game/render/soldier-look"
import { RemotePose } from "@/game/render/remote-pose"
import { WeaponCache, wornKey } from "@/game/render/weapon-cache"
import type { SoldierLook } from "@/game/data/wardrobe"
import type { Player } from "@/game/entities/player/player"
import type { ModelSource } from "@/game/render/model-factory"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import type { SkinLoadout } from "@/shared/types/skins"

/** Height of the model as exported, in metres. */
const MODEL_HEIGHT = 2.05
const SCALE = PLAYER_DIMENSIONS.height / MODEL_HEIGHT
/** The first-person body stands back, so the hips do not fill the view. */
const FPS_BACKWARD_OFFSET = 0.16
const FADE = 0.15
/** Bones the weapon clips take over. */
const UPPER = /^(torso|head|arm_|forearm_|hand_|fingers|fingertips|thumb)/
/** Ending of the clips that leave the upper body to the weapon. */
const LEGS = "#legs"

interface Body {
  root: THREE.Object3D
  mixer: THREE.AnimationMixer
  actions: Map<string, THREE.AnimationAction>
  current: THREE.AnimationAction | null
  upper: ArmLayer
  /** Bend of the torso toward where the player looks, taken off each frame. */
  bend: number
  dispose(): void
}

const play = (body: Body, name: string, loop: boolean) => {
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

export class SoldierView implements LoadFailures {
  readonly group = new THREE.Group()
  firstPerson: Body | null = null
  thirdPerson: Body | null = null
  loaded = false
  disposed = false
  loadError: unknown = null
  /** Read by the run between two waves: the soldier has no such pose. */
  relaxed = false
  /** The look its models were last dressed with. */
  #worn: SoldierLook
  /** What the upper body does with the weapon in hand. */
  readonly arms = new ArmAnimator()
  held: HeldModel | null = null
  /** Skins of whoever this soldier stands for. */
  skins: SkinLoadout = {}
  /** The key of the weapon asked for; a newer ask drops the one on its way. */
  #heldKey: string | null = null
  readonly #carried: WeaponCache
  #models: ModelSource
  /** A soldier of another machine: drawn whole, gliding between its snapshots. */
  #remote: boolean
  #remotePose: RemotePose | null = null
  #where = { x: 0, y: 0, z: 0, yaw: 0 }
  #loading: Promise<this> | null = null
  #last: {
    x: number
    z: number
  } | null = null

  constructor({ modelFactory, look = {}, remote = false }: { modelFactory: ModelSource; look?: SoldierLook; remote?: boolean }) {
    this.#worn = look
    this.#models = modelFactory
    this.#carried = new WeaponCache(modelFactory)
    this.#remote = remote
    this.group.name = "player-character"
  }

  load() {
    this.#loading ??= this.#create()
    return this.#loading
  }

  async #create() {
    const bodies = await Promise.all([
      this.#body(),
      this.#body(),
    ])

    if (this.disposed) {
      for (const body of bodies) body.dispose()

      return this
    }

    ;[this.firstPerson, this.thirdPerson] = bodies
    // Only the legs of the own body are framed.
    const torso = this.firstPerson.root.getObjectByName("torso")
    if (torso) torso.visible = false
    this.group.add(this.firstPerson.root, this.thirdPerson.root)
    this.loaded = true
    return this
  }

  async #body(): Promise<Body> {
    const instance = await this.#models.create(ASSET_IDS.PLAYER_SOLDIER, { castShadow: true })

    const root = instance.object
    root.scale.setScalar(SCALE)
    await dressSoldier(root, this.#worn, this.#models, { castShadow: true })
    const weapons = await this.#models.create(ASSET_IDS.ARMS_SOLDIER_CLIPS)

    const mixer = new THREE.AnimationMixer(root)
    const clips = instance.animations ?? []
    const legs = clips.map((clip) => {
      const lower = clip.clone()
      lower.name += LEGS
      lower.tracks = lower.tracks.filter(({ name }) => !UPPER.test(name))
      return lower
    })

    const upper = clipsByName(weapons.animations)
    weapons.dispose()
    return {
      root,
      mixer,
      actions: new Map([...clips, ...legs].map((clip) => [clip.name, mixer.clipAction(clip)])),
      current: null,
      upper: new ArmLayer(mixer, upper),
      bend: 0,
      dispose: () => {
        mixer.stopAllAction()
        instance.dispose()
      },
    }
  }

  update(dt: number, player: Player) {
    const fps = this.firstPerson
    const tps = this.thirdPerson
    if (!this.loaded || !player || !fps || !tps) return

    if (player.look !== this.#worn) {
      this.#worn = player.look

      for (const body of [fps, tps]) {
        dressSoldier(body.root, player.look, this.#models, { castShadow: true }).catch((error: unknown) => loadFailed(this, "the look of the soldier", error))
      }
    }

    // The first person is the player's own rule. A soldier of another machine is seen whole, even downed: its player's
    // own death would otherwise hide the body that falls.
    const firstPerson = !this.#remote && player.isFirstPersonView()
    fps.root.visible = firstPerson && player.posture !== PLAYER_POSTURES.PRONE
    tps.root.visible = !firstPerson

    const where = this.#whereOf(player, dt)
    const yaw = where.yaw + slideTurn(player.movement)
    fps.root.position.set(where.x + Math.sin(where.yaw) * FPS_BACKWARD_OFFSET, where.y, where.z + Math.cos(where.yaw) * FPS_BACKWARD_OFFSET)
    fps.root.rotation.set(0, yaw, 0)
    tps.root.position.set(where.x, where.y, where.z)
    tps.root.rotation.set(0, yaw, 0)

    const last = this.#last
    const velocity = last && dt > 0 ? { x: (where.x - last.x) / dt, z: (where.z - last.z) / dt } : { x: 0, z: 0 }
    this.#last = { x: where.x, z: where.z }

    const state = selectCharacterClip(player, velocity)
    const name = SOLDIER_CLIPS[state.name] ?? "idle"
    const evade = player.movement.evade
    // A roll puts the weapon away.
    const rolling = evade?.kind.startsWith("roll") ?? false
    this.#hold(player.weaponry.current)
    const held = this.held
    const armed = !!held && !rolling && player.alive && player.posture !== PLAYER_POSTURES.PRONE
    this.arms.stance = player.handling.aiming ? "aim" : player.movement.sprinting ? "sprint" : "hold"
    const pose = this.arms.update(dt)
    this.#showWeapon(tps, held, armed ? pose : null)

    for (const body of [fps, tps]) {
      const action = play(body, armed ? name + LEGS : name, state.loop)
      // A roll lasts as long as the game says.
      if (action && evade && rolling) action.timeScale = action.getClip().duration / evade.duration

      const torso = body.root.getObjectByName("torso")
      torso?.rotateX(-body.bend)
      body.mixer.update(dt)
      if (body === tps && armed && held) held.mixer.update(dt)
      body.bend = armed && body === tps ? player.pitch : 0
      torso?.rotateX(body.bend)
    }
  }

  /** Where the soldier is drawn this frame: where the player is, or a remote one gliding there. */
  #whereOf(player: Player, dt: number) {
    const where = this.#where

    if (!this.#remote) {
      where.x = player.position.x
      where.y = player.position.y
      where.z = player.position.z
      where.yaw = player.yaw
      return where
    }

    return (this.#remotePose ??= new RemotePose()).update(dt, player, where)
  }

  /** Put in the right hand the weapon the player carries, as it is worn; `null` empties the hand. */
  #hold(
    weapon: {
      id: string
      attachments: AttachmentLoadout
    } | null,
  ) {
    const worn = weapon && { id: weapon.id, skin: this.skins[weapon.id], mounted: weapon.attachments }
    const key = worn ? wornKey(worn) : null

    if (key === this.#heldKey) return

    this.#heldKey = key
    this.held?.object.removeFromParent()
    this.held = null
    this.arms.stop()

    if (!worn) return

    void this.#carried
      .take(worn)
      .then((held) => {
        const root = this.thirdPerson?.root
        if (!held || !root || this.disposed || key !== this.#heldKey) return

        this.held = held
        weaponBone(root).add(held.object)
        this.arms.draw()
      })
      .catch((error: unknown) => loadFailed(this, `the weapon ${worn.id}`, error))
  }

  #showWeapon(body: Body, held: HeldModel | null, pose: ArmPose | null) {
    if (held) held.object.visible = pose !== null
    body.upper.show(pose && held ? `${held.arm.model}__${pose.action}` : null, pose ?? undefined)
    if (pose && held) held.layer.show(pose.action, pose)
  }

  /** World position of the muzzle or bolt of the weapon seen in third person, or of its laser or its lamp; `null` when it is not on screen. */
  locate(part: string, out: THREE.Vector3): THREE.Vector3 | null {
    const held = this.held
    if (!held?.object.visible || !this.thirdPerson?.root.visible) return null

    return held.locate(part, out)
  }

  dispose() {
    if (this.disposed) return

    this.disposed = true
    this.loaded = false

    this.#carried.dispose()
    this.held = null
    this.firstPerson?.dispose()
    this.thirdPerson?.dispose()
    this.firstPerson = this.thirdPerson = null
    this.group.removeFromParent()
  }
}
