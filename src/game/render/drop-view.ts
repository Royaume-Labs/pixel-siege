/*
 * Stages the arrival: the aircraft and who is on board, the fall, the
 * parachutes and the flare, and the camera that films it. Read-only over the
 * drop system.
 */
import * as THREE from "three"

import { DROP } from "@/game/data/drop"
import type { SoldierLook } from "@/game/data/wardrobe"
import { BASE_ZOMBIE } from "@/game/data/zombies/spawn-rules"
import { playerOfSeat } from "@/game/net/seats"
import { ASSET_IDS, filedAssetId } from "@/game/render/asset-registry"
import { chase, film, follow, see, type DropLook } from "@/game/render/drop-camera"
import { dressShell, filmed, flyCraft, poseCrew } from "@/game/render/drop-craft"
import { DropFlare } from "@/game/render/drop-flare"
import { bakeZombie, DropHorde } from "@/game/render/drop-horde"
import { placeJumper, type Placing } from "@/game/render/drop-jumper"
import { DropLights } from "@/game/render/drop-lights"
import { DropModels, SOLDIER_SCALE, type Craft, type Anchor, type Rig } from "@/game/render/drop-rigs"
import { loadFailed, type LoadFailures } from "@/game/render/failed-load"
import { mergeStatic } from "@/game/render/merge-static"
import { dressSoldier } from "@/game/render/soldier-look"
import type { ModelSource } from "@/game/render/model-factory"
import type { Quality } from "@/game/render/quality"
import type { DropSystem, Point } from "@/game/systems/drop/drop-system"
import type { SkinLoadout } from "@/shared/types/skins"

export interface DropActor {
  /** What the player's soldier wears. */
  look?: SoldierLook
  /** Skins of the player, as the server gave them. */
  skins?: SkinLoadout
  id: number
  /** Where this player is said to be, once out of the aircraft. */
  position: Point
}

/** The arrival once its models are in. */
interface Stage extends Craft {
  flare: DropFlare
  horde: DropHorde
  /** The door: where the jump starts and which way it faces. */
  exit: Anchor | null
}

export class DropView implements LoadFailures {
  readonly group = new THREE.Group()
  loaded = false
  disposed = false
  loadError: unknown = null
  /** 1 hides the whole frame: cuts between shots. */
  fade = 1
  #models: DropModels
  #system: DropSystem
  #ground: (x: number, z: number) => number
  /** Flies with the aircraft; model units, soldier sized. */
  #craft = new THREE.Group()
  #sky = new THREE.Group()
  #stage: Stage | null = null
  #rigs = new Map<number, Rig>()
  #loadingRigs = new Set<number>()
  readonly #lights: DropLights
  #free: (x: number, z: number) => boolean
  #anchors = new Map<string, Anchor>()
  #clock = 0
  /** What the jumpers are placed with, from frame to frame. */
  readonly #placing: Placing

  constructor({
    modelFactory,
    system,
    heightAt,
    freeAt = () => true,
    quality,
  }: {
    modelFactory: ModelSource
    system: DropSystem
    heightAt: (x: number, z: number) => number
    /** Open ground, where the zombies seen from the air may stand. */
    freeAt?: (x: number, z: number) => boolean
    /** The quality in play, the highest without one: without its point lights, only what shines of itself does. */
    quality?: Quality | undefined
  }) {
    this.#models = new DropModels(modelFactory)
    this.#system = system
    this.#ground = heightAt
    this.#free = freeAt
    this.group.name = "arrival"
    this.#craft.scale.setScalar(SOLDIER_SCALE)
    this.group.add(this.#craft, this.#sky)
    // The lights stand in the scene from here, dark; the rest waits for its models.
    this.#craft.visible = false
    this.#sky.visible = false
    this.#lights = new DropLights(this.group, system, quality)
    this.#placing = {
      system,
      anchors: this.#anchors,
      sidearm: (rig, visible) => this.#models.showSidearm(rig, visible),
      parents: { sky: this.#sky, craft: this.#craft },
      exit: null,
      eyes: false,
      groundBelow: 0,
    }
  }

  async load(): Promise<this> {
    const solo = this.#system.mode === "solo"
    const [interior, exterior] = await Promise.all([
      this.#models.model(solo ? ASSET_IDS.DROP_HELICOPTER_INTERIOR : ASSET_IDS.DROP_CARGO_INTERIOR),
      this.#models.model(solo ? ASSET_IDS.DROP_HELICOPTER_EXTERIOR : ASSET_IDS.DROP_CARGO_EXTERIOR),
    ])
    const flare = await this.#models.model(ASSET_IDS.DROP_FLARE)
    // Craft a helicopter the jumpmaster sits behind the pilot and the copilot; aboard a plane he is alone.
    const crew: Rig[] = solo
      ? await Promise.all([
          this.#models.rig(),
          this.#models.rig(),
          this.#models.rig(),
        ])
      : [await this.#models.rig()]
    const zombie = await this.#zombie()

    await this.#addRig(this.#system.localId)

    if (this.disposed) return this

    interior.root.updateMatrixWorld(true)
    interior.root.traverse((node) => {
      if (!/^(seat_|jump_point)/.test(node.name)) return

      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(node.getWorldQuaternion(new THREE.Quaternion()))
      this.#anchors.set(node.name, { position: node.getWorldPosition(new THREE.Vector3()), yaw: Math.atan2(-forward.x, -forward.z) })
    })
    // Lamps, screens and panels have no emissive texture of their own.
    interior.root.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return
      if (!/^(lamp|screen|light)_/.test(node.name)) return

      const material = (node.material as THREE.MeshStandardMaterial).clone()
      material.emissive = new THREE.Color(0xffffff)
      material.emissiveMap = material.map
      material.emissiveIntensity = 1.4
      node.material = material
      node.name = `${node.name}#lit`
      this.#models.owned.push(material)
    })

    for (const model of [interior, exterior]) {
      const clips = [...model.actions.values()].map((a) => a.getClip())
      this.#models.owned.push(...mergeStatic(model.root, clips))
    }

    this.#craft.add(interior.root, exterior.root)

    for (const member of crew) this.#craft.add(member.root)

    const { zone } = this.#system
    const light = new DropFlare(flare.root, zone)
    this.#models.owned.push(light)
    this.#sky.add(light.group)
    const horde = new DropHorde({ zone, heightAt: this.#ground, free: this.#free, model: zombie })
    this.#models.owned.push(horde)
    this.#sky.add(horde.mesh)
    this.#stage = {
      interior,
      exterior,
      master: solo ? crew[2] : crew[0],
      pilots: solo ? [crew[0], crew[1]] : null,
      flare: light,
      horde,
      exit: this.#anchors.get("jump_point") ?? null,
    }

    this.#craft.visible = true
    this.#sky.visible = true
    this.loaded = true
    return this
  }

  /**
   * The quality in play, from the settings between two frames: a light added
   * to the scene or taken from it rebuilds every shader, which the loop never does.
   */
  setQuality(quality: Quality) {
    this.#lights.setQuality(quality)
    this.#lights.shine(this.#system.aircraft(), this.#clock, this.#craft.visible)
  }

  async #addRig(id: number) {
    if (this.#rigs.has(id) || this.#loadingRigs.has(id)) return

    this.#loadingRigs.add(id)
    const rig = await this.#models.rig()
    this.#loadingRigs.delete(id)

    if (this.disposed) return

    if (id !== this.#system.localId) {
      // The number over their head is the player's: their seat plus one.
      rig.tag = this.#models.nameTag(`JOUEUR ${playerOfSeat(id)}`)
      if (rig.tag) rig.root.add(rig.tag)
    }

    this.#rigs.set(id, rig)
    this.#craft.add(rig.root)
  }

  /** `firstPerson`: the view the local player chose, followed under the canopy alone. */
  update(dt: number, actors: readonly DropActor[], look: DropLook, camera: THREE.PerspectiveCamera, firstPerson: boolean) {
    const stage = this.#stage
    if (!stage) return

    const system = this.#system
    this.#clock += dt
    const { stage: at } = system.stage(system.localId)
    const hanging = at === "canopy" || at === "landing"

    for (const { id } of actors) void this.#addRig(id).catch((error: unknown) => loadFailed(this, `the rig of player ${playerOfSeat(id)}`, error))

    for (const [id, rig] of this.#rigs) {
      if (id !== system.localId && !actors.some((actor) => actor.id === id)) {
        rig.root.visible = false
      }
    }

    const opening = system.cabinTime < 0
    const craft = system.aircraft()
    this.#craft.position.set(craft.x, craft.y, craft.z)
    flyCraft(this.#placing, dt, opening, stage)
    poseCrew(this.#placing, stage)
    this.#placing.exit = stage.exit
    this.#placing.groundBelow = this.#groundBelow()
    this.#placing.eyes = !opening && !filmed(system, system.localId) && (!hanging || firstPerson)

    for (const actor of actors) {
      const rig = this.#rigs.get(actor.id)

      if (rig && actor.look && rig.worn !== actor.look) {
        rig.worn = actor.look
        dressSoldier(rig.root, actor.look, this.#models.factory).catch((error: unknown) => loadFailed(this, "the look of a jumper", error))
      }

      if (rig && actor.skins) {
        this.#models.wearSidearm(rig, actor.skins.pistol).catch((error: unknown) => loadFailed(this, "the sidearm of a jumper", error))
      }

      placeJumper(this.#placing, actor, rig, dt)
    }

    for (const member of [stage.master, ...(stage.pilots ?? [])]) member.mixer.update(0)

    stage.flare.update(system.cabinTime >= DROP[system.mode].flare, this.#clock)
    this.#lights.shine(craft, this.#clock, this.#craft.visible)
    this.#showHorde(stage.horde)
    dressShell(system, opening, stage.exterior, stage.exit)
    this.group.updateMatrixWorld(true)

    if (system.grounded) return

    // Nowhere to leap from, or nobody to leap: the camera stays where it is.
    if (!stage.exit) return

    const rig = this.#rigs.get(system.localId)
    if (!rig) return

    const shot = { system, craft: this.#craft, rig, exit: stage.exit }
    if (opening) film(shot, camera)
    else if (filmed(system, system.localId)) follow(shot, look, camera)
    // Hanging under the canopy, the player who chose the third person sees themselves.
    else if (hanging && !firstPerson) chase(shot, look, camera)
    else see(shot, look, camera)
    // A short cut through black around the boarding and at the start.
    this.fade = Math.max(0, 1 - system.time / 0.8, 1 - Math.abs(system.cabinTime) / 0.5)
  }

  /** The ground under the zone the squad falls to. */
  #groundBelow() {
    const { x, z } = this.#system.target()
    return this.#ground(x, z)
  }

  /** The real zombie for the crowd, or nothing: boxes stand in for it. */
  async #zombie() {
    return this.#models.factory
      .create(filedAssetId(`enemies/${BASE_ZOMBIE}`))
      .then((model) => {
        const baked = bakeZombie(model.object, model.animations)
        model.dispose()
        return baked
      })
      .catch((error: unknown) => {
        loadFailed(this, "the zombie of the crowd", error)
        return null
      })
  }

  /** Zombies of the crowd around a point, to hand over to the first wave. */
  hordeNear(
    point: {
      x: number
      z: number
    },
    min: number,
    max: number,
  ) {
    return this.#stage?.horde.near(point, min, max) ?? []
  }

  /** Stays until the squad is down: the wave takes over in the same frame. */
  #showHorde(horde: DropHorde) {
    const system = this.#system
    const ground = this.#groundBelow()
    const at = system.airPosition(ground)
    const landed = system.stage(system.localId).stage === "landed"
    horde.mesh.visible = true
    horde.update(this.#clock, landed || !at ? 0 : at.y - ground)
  }

  /** Everyone is down: only the flare stays, to light the zone. */
  clear() {
    this.#craft.visible = false
    this.loaded = false

    for (const rig of this.#rigs.values()) rig.root.visible = false

    this.#stage?.flare.clear()

    if (this.#stage) this.#stage.horde.mesh.visible = false
    // The lights of the cabin go dark, not away.
    this.#lights.shine(this.#system.aircraft(), this.#clock, false)
  }

  dispose() {
    if (this.disposed) return

    this.disposed = true
    this.loaded = false
    this.#lights.dispose()

    this.#models.dispose()
    this.#rigs.clear()
    this.#stage = null
    this.group.removeFromParent()
  }
}
