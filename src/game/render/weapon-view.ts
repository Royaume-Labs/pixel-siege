/*
 * The first-person arms and the weapon they hold, hung from an anchor that
 * copies the camera. The arms wear the sleeves and gloves of the look of the
 * player (`soldier-look.ts`), as the soldier seen in third person does
 * (`soldier-view.ts`). Read-only over the player.
 */
import * as THREE from "three"

import { ArmAnimator, type ArmLayer } from "@/game/render/arm-clips"
import type { HeldModel } from "@/game/render/arm-weapon"
import { loadArms, type Arms } from "@/game/render/arm-model"
import { loadFailed, type LoadFailures } from "@/game/render/failed-load"
import { GrenadeHand, grenadeClips } from "@/game/render/grenade-hands"
import { drawOnTop } from "@/game/render/held-depth"
import { SLEEVE_END, SLEEVE_REACH } from "@/game/render/sleeves"
import { WeaponCache, wornKey, type WornWeapon } from "@/game/render/weapon-cache"
import { WeaponRecoil } from "@/game/render/weapon-recoil"
import { WeaponSway } from "@/game/render/weapon-sway"
import type { ScopeKind } from "@/game/data/kingdom-arms"
import type { KickLook } from "@/game/data/shot-effects"
import type { SoldierLook } from "@/game/data/wardrobe"
import type { Player } from "@/game/entities/player/player"
import type { GrenadePhase } from "@/game/systems/combat/grenade-hand"
import type { ModelSource } from "@/game/render/model-factory"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import type { SkinLoadout } from "@/shared/types/skins"

/** Time to bring the weapon to the sights, that of the clip cross fade. */
const AIM_SECONDS = 0.15
/**
 * The arms are authored for a near plane of 2 cm. Scaled around the eye they
 * look the same and stay clear of the one of the game.
 */
const ARMS_SCALE = 3

/** Flags of the game on the weapon in hand. */
export interface ArmsState {
  aiming?: boolean
  sprinting?: boolean
}

export class PlayerWeaponView implements LoadFailures {
  readonly group = new THREE.Group()
  /** Copies the camera. */
  readonly anchor = new THREE.Group()
  /** Moved by the recoil and the sway, around the eye. */
  readonly pivot = new THREE.Group()
  readonly animator = new ArmAnimator()
  loaded = false
  disposed = false
  loadError: unknown = null
  /** Weapon in hand, by its game id; `null` empties the hands. */
  weaponId: string | null
  held: HeldModel | null = null
  /** What is mounted on the weapon in hand. */
  #mounted: AttachmentLoadout = {}
  #skins: SkinLoadout = {}
  /** The look whose sleeves and gloves are worn, asked for before the arms are in or after. */
  #look: SoldierLook | null = null
  #arms: Arms | null = null
  /** The grenade that takes the weapon's place in the hands. */
  #grenade: GrenadeHand | null = null
  /** The phase of the grenade asked for; a phase asked before the arms are in shows as they come. */
  #grenadePhase: GrenadePhase | null = null
  #models: ModelSource
  readonly #carried: WeaponCache
  #loading: Promise<this> | null = null
  #aimShare = 0
  readonly #recoil = new WeaponRecoil()
  readonly #sway = new WeaponSway()

  constructor({ modelFactory, weaponId, attachments = {} }: { modelFactory: ModelSource; weaponId: string; attachments?: AttachmentLoadout }) {
    this.#models = modelFactory
    this.#carried = new WeaponCache(modelFactory)
    this.weaponId = weaponId
    this.#mounted = attachments
    this.group.name = "player-weapon"
    this.anchor.name = "first-person-anchor"
    this.pivot.scale.setScalar(ARMS_SCALE)
    this.anchor.add(this.pivot)
    this.group.add(this.anchor)
  }

  /** The clips of the arms on show; `null` before they are in. */
  get layer(): ArmLayer | null {
    return this.#arms?.layer ?? null
  }

  load(): Promise<this> {
    this.#assertNotDisposed()
    this.#loading ??= this.#create()
    return this.#loading
  }

  async #create() {
    const arms = await loadArms(this.#models)

    if (this.disposed) {
      arms.dispose()
      return this
    }

    this.#arms = arms
    const grenade = grenadeClips(arms.object, arms.clips)

    for (const clip of grenade.clips.values()) arms.clips.set(clip.name, clip)

    this.#grenade = new GrenadeHand(arms.object, grenade, this.#models, (error) => loadFailed(this, "the grenade", error))
    if (this.#grenadePhase !== null) this.#grenade.show(this.#grenadePhase, this.animator)
    this.pivot.add(arms.object)
    arms.wear(this.#look, this)
    const worn = this.#worn()
    if (worn) await this.#take(worn)
    this.loaded = !this.disposed
    return this
  }

  /** Wear these skins from now on, the weapon in hand included. */
  setSkins(skins: SkinLoadout) {
    const before = this.#wornKey()
    this.#skins = skins

    // The weapon in hand wears another skin now: taken again, in it.
    if (this.#arms && before !== null && before !== this.#wornKey()) this.#retake()
  }

  /** Wear the sleeves and gloves of this look from now on. */
  setLook(look: SoldierLook) {
    if (look === this.#look) return

    this.#look = look
    this.#arms?.wear(look, this)
  }

  /** The weapon asked for, as it is worn; `null` with empty hands. */
  #worn(): WornWeapon | null {
    const { weaponId } = this
    return weaponId === null ? null : { id: weaponId, skin: this.#skins[weaponId], mounted: this.#mounted }
  }

  #wornKey(): string | null {
    const worn = this.#worn()
    return worn && wornKey(worn)
  }

  /**
   * Takes in hand the weapon as worn. Left for another, re-skinned or
   * re-mounted while it loaded, it is let go: the weapon asked for since is
   * on its way.
   */
  async #take(worn: WornWeapon) {
    const held = await this.#carried.take(worn).catch((error: unknown) => loadFailed(this, `the weapon ${worn.id}`, error))
    const arms = this.#arms

    if (!held || !arms || this.disposed || wornKey(worn) !== this.#wornKey()) return

    this.held = held
    drawOnTop(held.object)
    arms.hand.add(held.object)
    this.animator.draw()
  }

  /** Forgets the weapon in hand and takes again the one asked for. */
  #retake() {
    this.held?.object.removeFromParent()
    this.held = null
    const worn = this.#worn()
    if (worn) void this.#take(worn)
  }

  /** Take another weapon in hand, playing its draw clip; `mounted` is what is mounted on it. */
  equip(weaponId: string | null, mounted: AttachmentLoadout = {}) {
    this.#assertNotDisposed()

    const before = this.#wornKey()
    this.weaponId = weaponId
    this.#mounted = mounted

    if (before === this.#wornKey()) return

    this.animator.stop()
    if (this.#arms) this.#retake()
  }

  /** Show the grenade instead of the weapon; `null` takes the weapon back. Asked before the arms are in, it shows as they come. */
  grenade(phase: GrenadePhase | null) {
    this.#assertNotDisposed()

    if (phase === this.#grenadePhase) return

    this.#grenadePhase = phase
    this.#grenade?.show(phase, this.animator)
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
   * bolt. `null` when the hands are empty or the weapon is not on screen.
   */
  locate(part: string, out: THREE.Vector3): THREE.Vector3 | null {
    if (!this.held || !this.pivot.visible || this.#grenade?.phase) return null

    // Back to the true size of the arms, as seen from the eye.
    const eye = this.anchor.position
    return this.held.locate(part, out)?.sub(eye).divideScalar(ARMS_SCALE).add(eye) ?? null
  }

  update(dt: number, player: Player, { aiming = false, sprinting = false }: ArmsState = {}, camera: THREE.Object3D | null = null) {
    this.#assertNotDisposed()

    const arms = this.#arms
    if (!this.loaded || !player || !arms) return

    if (player.look !== this.#look) this.setLook(player.look)

    if (camera) {
      this.anchor.position.copy(camera.position)
      this.anchor.quaternion.copy(camera.quaternion)
    }

    const grenade = this.#grenade?.phase ?? null
    this.animator.stance = (grenade ? grenade === "aiming" : aiming) ? "aim" : sprinting && player.moving && player.grounded ? "sprint" : "hold"
    this.#aimShare = THREE.MathUtils.clamp(this.#aimShare + (aiming && !grenade ? dt : -dt) / AIM_SECONDS, 0, 1)
    const pose = this.animator.update(dt)
    arms.stretch(pose.action === "equip" ? SLEEVE_END : SLEEVE_REACH)
    const held = this.held
    const action = `${grenade ? "grenade" : held?.arm.model}__${pose.action}`
    arms.layer.show(
      grenade || held ? action : null,
      // The grenade's clips last as long as their steps.
      grenade && !this.#grenade?.has(pose.action) ? { ...pose, action: "hold" } : pose,
    )
    if (held) held.object.visible = !grenade
    if (!grenade) held?.layer.show(`fps_${pose.action}`, pose)
    arms.mixer.update(dt)
    held?.mixer.update(dt)
    this.#grenade?.update(dt)

    this.#recoil.update(dt)
    this.#sway.update(dt, player, aiming)
    const sway = this.#sway
    const { back, rise, turn, roll } = this.#recoil
    this.pivot.position.set(sway.x, sway.y, back)
    this.pivot.rotation.set(sway.pitch + rise, sway.yaw - turn, sway.roll + roll)
    // The one rule of the first person is the player's: the hands show where the eye is, scope aside.
    this.pivot.visible = !!(held || grenade) && player.isFirstPersonView() && this.scope === null
  }

  dispose() {
    if (this.disposed) return

    this.disposed = true
    this.loaded = false

    this.#carried.dispose()
    this.#grenade?.dispose()
    this.#grenade = null
    this.#arms?.dispose()
    this.#arms = null
    this.held = null
    this.group.removeFromParent()
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error("Cannot use a disposed weapon view")
    }
  }
}
