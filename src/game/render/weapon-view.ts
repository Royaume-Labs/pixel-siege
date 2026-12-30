/*
 * The first-person arms and the weapon they hold, hung from an anchor that
 * copies the camera. The arms wear the sleeves and gloves of the look of the
 * player (`soldier-look.ts`), as the soldier seen in third person does
 * (`soldier-view.ts`). Read-only over the player.
 */
import * as THREE from "three"

import { ASSET_IDS } from "@/game/render/asset-registry"
import { ArmAnimator, ArmLayer, clipsByName } from "@/game/render/arm-clips"
import type { SkinLoadout } from "@/game/data/skins"
import type { SoldierLook } from "@/game/data/wardrobe"
import { brighten, heldWeapon, type HeldModel } from "@/game/render/arm-weapon"
import { partNode } from "@/game/render/attachment-view"
import { attachmentsKey, type AttachmentLoadout } from "@/game/weapons/attachments"
import { GRENADE_STEPS, GrenadeProp, grenadeClips } from "@/game/render/grenade-hands"
import { bareArms, dressArms } from "@/game/render/soldier-look"
import { WeaponRecoil } from "@/game/render/weapon-recoil"
import { WeaponSway } from "@/game/render/weapon-sway"
import type { ScopeKind } from "@/game/data/kingdom-arms"
import type { KickLook } from "@/game/data/shot-effects"
import type { Player } from "@/game/entities/player/player"
import type { GrenadePhase } from "@/game/systems/combat/grenade-hand"
import type { ModelInstance, ModelSource } from "@/game/render/model-factory"

/** Time to bring the weapon to the sights, that of the clip cross fade. */
const AIM_SECONDS = 0.15
/**
 * The arms are authored for a near plane of 2 cm. Scaled around the eye they
 * look the same and stay clear of the one of the game.
 */
const ARMS_SCALE = 3
/**
 * How far up each sleeve goes past the shoulder, in metres. Some clips hold a
 * shoulder in front of the eye: the sleeve has to leave the screen.
 */
const SLEEVE_REACH = 0.55
/** The sleeve as delivered, which the draw of a weapon keeps: it swings by the eye. */
const SLEEVE_END = 0.044
/** A reach no sleeve was ever given: the next frame stretches them all. */
const UNSTRETCHED = -1

/** Move the shoulder end of the sleeves under the bone `name` off screen: the exported one, or the piece of the look. Safe to repeat. */
export function reachOffScreen(arms: THREE.Object3D, name: string, reach = SLEEVE_REACH) {
  for (const child of arms.getObjectByName(name)?.children ?? []) {
    // A piece of several materials is a group of one mesh each.
    for (const mesh of child instanceof THREE.Group ? child.children : [child]) {
      if (!(mesh instanceof THREE.Mesh)) continue

      const position = mesh.geometry.getAttribute("position")

      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) > 0) position.setY(i, reach)
      }

      position.needsUpdate = true
      mesh.geometry.computeBoundingBox()
      mesh.geometry.computeBoundingSphere()
    }
  }
}
/** Share of the depth buffer kept for what the player holds. */
const HELD_DEPTH = 0.05

/**
 * Draw `object` over the world: its depth is squeezed in front of everything
 * else, so neither a wall nor a body covers it. It still hides its own back and
 * what is drawn behind it.
 */
export function drawOnTop(object: THREE.Object3D) {
  object.traverse((child) => {
    // A weapon is taken in hand again and again: once is enough.
    if (!(child instanceof THREE.Mesh) || child.userData.onTop) return

    child.userData.onTop = true
    // A skin may already move with each frame.
    const before = child.onBeforeRender
    child.onBeforeRender = (...frame) => {
      before.apply(child, frame)
      frame[0].getContext().depthRange(0, HELD_DEPTH)
    }
    child.onAfterRender = (renderer) => renderer.getContext().depthRange(0, 1)
  })
}

/** Flags of the game on the weapon in hand. */
export interface ArmsState {
  aiming?: boolean
  sprinting?: boolean
}

export class PlayerWeaponView {
  readonly group = new THREE.Group()
  /** Copies the camera. */
  readonly anchor = new THREE.Group()
  /** Moved by the recoil and the sway, around the eye. */
  readonly pivot = new THREE.Group()
  readonly animator = new ArmAnimator()
  loaded = false
  disposed = false
  /** Weapon in hand, by its game id; `null` empties the hands. */
  weaponId: string | null
  held: HeldModel | null = null
  /** What is mounted on the weapon in hand. */
  #mounted: AttachmentLoadout = {}
  #skins: SkinLoadout = {}
  /** The look whose sleeves and gloves are worn, once they have arrived. */
  #look: SoldierLook | null = null
  arms: ModelInstance | null = null
  #reach = UNSTRETCHED
  layer: ArmLayer | null = null
  #mixer: THREE.AnimationMixer | null = null
  #hand: THREE.Object3D | null = null
  #leftHand: THREE.Object3D | null = null
  #grenade: GrenadeProp | null = null
  #grenadePhase: GrenadePhase | null = null
  #grenadeClips: ReadonlyMap<string, THREE.AnimationClip> = new Map()
  #modelFactory: ModelSource
  #carried = new Map<string, Promise<HeldModel | null>>()
  #loading: Promise<this> | null = null
  #aimShare = 0
  readonly #recoil = new WeaponRecoil()
  readonly #sway = new WeaponSway()

  constructor({ modelFactory, weaponId, attachments = {} }: { modelFactory: ModelSource; weaponId: string; attachments?: AttachmentLoadout }) {
    this.#modelFactory = modelFactory
    this.weaponId = weaponId
    this.#mounted = attachments
    this.group.name = "player-weapon"
    this.anchor.name = "first-person-anchor"
    this.pivot.scale.setScalar(ARMS_SCALE)
    this.anchor.add(this.pivot)
    this.group.add(this.anchor)
  }

  load(): Promise<this> {
    this.#assertNotDisposed()
    this.#loading ??= this.#create()
    return this.#loading
  }

  async #create() {
    const arms = await this.#modelFactory.create(ASSET_IDS.ARMS_FPS, { castShadow: false })

    if (this.disposed) {
      arms.dispose()
      return this
    }

    this.arms = arms
    brighten(arms.object)
    drawOnTop(arms.object)
    this.#mixer = new THREE.AnimationMixer(arms.object)
    const clips = clipsByName(arms.animations)
    const grenade = grenadeClips(arms.object, clips)
    this.#grenadeClips = grenade.clips

    for (const clip of grenade.clips.values()) clips.set(clip.name, clip)

    this.layer = new ArmLayer(this.#mixer, clips)
    this.#hand = arms.object.getObjectByName("weapon_right") ?? arms.object
    this.#leftHand = arms.object.getObjectByName("weapon_left") ?? null
    this.#grenade = new GrenadeProp(grenade.upright, drawOnTop)
    this.#hand.add(this.#grenade.object)
    this.pivot.add(arms.object)
    this.#dress()
    if (this.weaponId) await this.#take(this.weaponId, this.#mounted)
    this.loaded = !this.disposed
    return this
  }

  #sleeves(reach: number) {
    if (reach === this.#reach) return

    this.#reach = reach
    reachOffScreen(this.arms!.object, "arm_left", reach)
    reachOffScreen(this.arms!.object, "arm_right", reach)
  }

  /** Wear these skins from now on, the weapon in hand included. */
  setSkins(skins: SkinLoadout) {
    const id = this.weaponId
    const changed = id !== null && skins[id] !== this.#skins[id]
    this.#skins = skins

    if (!changed || !this.arms) return

    this.held?.object.removeFromParent()
    this.held = null
    this.#take(id, this.#mounted).catch((error: unknown) => console.error("Cannot show a weapon", error))
  }

  /** Wear the sleeves and gloves of this look from now on. */
  setLook(look: SoldierLook) {
    if (look === this.#look) return

    this.#look = look
    if (this.arms) this.#dress()
  }

  #dress() {
    const look = this.#look
    const { object } = this.arms!

    if (!look) return

    dressArms(object, look, this.#modelFactory)
      .then((worn) => {
        if (this.disposed) return bareArms(object)

        // The new sleeves have not been stretched yet.
        this.#reach = UNSTRETCHED

        for (const node of worn ?? []) drawOnTop(node)
      })
      .catch((error: unknown) => console.warn("Cannot dress the arms", error))
  }

  async #take(id: string, mounted: AttachmentLoadout) {
    const skin = this.#skins[id]
    const key = `${id}:${skin ?? ""}:${attachmentsKey(mounted)}`
    let carried = this.#carried.get(key)

    if (!carried) {
      carried = heldWeapon(id, this.#modelFactory, skin, mounted)
      this.#carried.set(key, carried)
    }

    const held = await carried

    if (!held || this.disposed || this.weaponId !== id) return
    // Another skin or other attachments may have been asked for while this one loaded.
    if (this.#skins[id] !== skin || attachmentsKey(this.#mounted) !== attachmentsKey(mounted)) return

    this.held = held
    drawOnTop(held.object)
    this.#hand!.add(held.object)
    this.animator.draw()
  }

  /** Take another weapon in hand, playing its draw clip; `mounted` is what is mounted on it. */
  equip(weaponId: string | null, mounted: AttachmentLoadout = {}) {
    this.#assertNotDisposed()

    if (weaponId === this.weaponId && attachmentsKey(mounted) === attachmentsKey(this.#mounted)) return

    this.weaponId = weaponId
    this.#mounted = mounted
    this.held?.object.removeFromParent()
    this.held = null
    this.animator.stop()

    if (!this.arms || weaponId === null) return

    this.#take(weaponId, mounted).catch((error: unknown) => console.error("Cannot load a weapon", error))
  }

  /** Show the grenade instead of the weapon; `null` takes the weapon back. */
  grenade(phase: GrenadePhase | null) {
    this.#assertNotDisposed()
    const from = this.#grenadePhase

    if (phase === from) return

    this.#grenadePhase = phase
    this.#grenade?.show(phase)
    if (!phase) this.animator.draw()
    else if (!from) this.animator.act(GRENADE_STEPS.equip)
    else this.animator.act(GRENADE_STEPS[phase])
  }

  /** The recoil on top of the fire clip. */
  kick(look: KickLook, aimed = false, side?: number, up?: number) {
    this.#recoil.kick(look, aimed, side, up)
  }

  /** The scope to lay over the screen, once the sights are up. */
  get scope(): ScopeKind | null {
    return this.#aimShare >= 1 ? (this.held?.arm.scope ?? null) : null
  }

  /**
   * World position of the muzzle of the weapon in view, of its bolt, or of
   * its laser or its lamp, written into `out`; the casings leave from its
   * bolt. `null` when the weapon has no such part.
   */
  locate(part: string, out: THREE.Vector3): THREE.Vector3 | null {
    if (!this.held || !this.pivot.visible || this.#grenadePhase) return null

    const node = partNode(this.held.object, this.held.arm.model, part)

    if (!node) return null

    node.updateWorldMatrix(true, false)
    node.getWorldPosition(out)
    // Back to the true size of the arms, as seen from the eye.
    const eye = this.anchor.position
    return out.sub(eye).divideScalar(ARMS_SCALE).add(eye)
  }

  update(dt: number, player: Player, { aiming = false, sprinting = false }: ArmsState = {}, camera: THREE.Object3D | null = null) {
    this.#assertNotDisposed()

    if (!this.loaded || !player) return

    if (player.look !== this.#look) this.setLook(player.look)

    if (camera) {
      this.anchor.position.copy(camera.position)
      this.anchor.quaternion.copy(camera.quaternion)
    }

    const grenade = this.#grenadePhase
    this.animator.stance = (grenade ? grenade === "aiming" : aiming) ? "aim" : sprinting && player.moving && player.grounded ? "sprint" : "hold"
    this.#aimShare = THREE.MathUtils.clamp(this.#aimShare + (aiming && !grenade ? dt : -dt) / AIM_SECONDS, 0, 1)
    const pose = this.animator.update(dt)
    this.#sleeves(pose.action === "equip" ? SLEEVE_END : SLEEVE_REACH)
    const held = this.held
    const action = `${grenade ? "grenade" : held?.arm.model}__${pose.action}`
    this.layer!.show(
      grenade || held ? action : null,
      // The grenade's clips last as long as their steps.
      grenade && !this.#grenadeClips.has(pose.action) ? { ...pose, action: "hold" } : pose,
    )
    if (held) held.object.visible = !grenade
    if (!grenade) held?.layer.show(`fps_${pose.action}`, pose)
    this.#mixer!.update(dt)
    held?.mixer.update(dt)
    if (grenade) this.#grenade?.update(dt, grenade, this.#leftHand)

    this.#recoil.update(dt)
    this.#sway.update(dt, player, aiming)
    const sway = this.#sway
    const { back, rise, turn, roll } = this.#recoil
    this.pivot.position.set(sway.x, sway.y, back)
    this.pivot.rotation.set(sway.pitch + rise, sway.yaw - turn, sway.roll + roll)
    this.pivot.visible = !!(held || grenade) && player.isFirstPersonView() && this.scope === null
  }

  dispose() {
    if (this.disposed) return

    this.disposed = true
    this.loaded = false

    for (const carried of this.#carried.values()) {
      void carried.then((held) => held?.dispose()).catch(() => {})
    }

    this.#carried.clear()
    this.#grenade?.dispose()
    this.#grenade = null
    this.#mixer?.stopAllAction()
    if (this.arms) bareArms(this.arms.object)
    this.arms?.dispose()
    this.held = this.arms = this.layer = null
    this.group.removeFromParent()
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error("Cannot use a disposed weapon view")
    }
  }
}
