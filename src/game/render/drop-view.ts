/*
 * Stages the arrival: the aircraft and who is on board, the fall, the
 * parachutes and the flare, and the camera that films it. Read-only over the
 * drop system.
 */
import * as THREE from "three"

import { DROP } from "@/game/data/drop"
import type { SkinLoadout } from "@/game/data/skins"
import type { SoldierLook } from "@/game/data/wardrobe"
import type { DropStage, DropSystem, Point } from "@/game/systems/drop/drop-system"
import { ASSET_IDS } from "@/game/render/asset-registry"
import { chase, doorYaw, film, follow, see, type DropLook } from "@/game/render/drop-camera"
import { DropFlare } from "@/game/render/drop-flare"
import { bakeZombie, DropHorde } from "@/game/render/drop-horde"
import { DropLights } from "@/game/render/drop-lights"
import { DropModels, LEAVE, pose, smooth, SOLDIER_SCALE, type Anchor, type Model, type Rig } from "@/game/render/drop-rigs"
import { mergeStatic } from "@/game/render/merge-static"
import type { ModelSource } from "@/game/render/model-factory"
import type { GltfResource } from "@/game/render/model-loader"
import type { Quality } from "@/game/render/quality"
import { dressSoldier } from "@/game/render/soldier-look"

const UNIT = 1 / 16
/** How far `sit_stand_up` carries the soldier forward. */
const STAND_STEP = 7.4 * UNIT
/** Seconds to walk from the bench to the spot in the line. */
const TO_LINE = 1.6
const TO_DOOR = 0.7
/** Share of the way to the door walked by a lone player once up. */
const SOLO_DOOR_STEP = 0.55
/** Lateral metres per second that count as steering under the canopy. */
const TURN_SPEED = 2.5

export interface DropActor {
  /** What the player's soldier wears. */
  look?: SoldierLook
  /** Skins of the player, as the server gave them. */
  skins?: SkinLoadout
  id: number
  /** Where this player is said to be, once out of the aircraft. */
  position: Point
}

export class DropView {
  readonly group = new THREE.Group()
  loaded = false
  disposed = false
  /** 1 hides the whole frame: cuts between shots. */
  fade = 1
  #models: DropModels
  #system: DropSystem
  #ground: (x: number, z: number) => number
  /** Flies with the aircraft; model units, soldier sized. */
  #craft = new THREE.Group()
  #sky = new THREE.Group()
  #interior: (Model & { playing: Map<string, THREE.AnimationAction> }) | null = null
  #exterior: Model | null = null
  #crew: Rig[] = []
  #rigs = new Map<number, Rig>()
  #loadingRigs = new Set<number>()
  #flare: DropFlare | null = null
  #horde: DropHorde | null = null
  readonly #lights: DropLights
  #free: (x: number, z: number) => boolean
  #zombieModel: (() => Promise<GltfResource>) | undefined
  #anchors = new Map<string, Anchor>()
  #clock = 0
  /** Whether the local player looks through their own eyes this frame. */
  #eyes = false

  constructor({
    modelFactory,
    system,
    heightAt,
    freeAt = () => true,
    zombie,
    quality,
  }: {
    modelFactory: ModelSource
    system: DropSystem
    heightAt: (x: number, z: number) => number
    /** Open ground, where the zombies seen from the air may stand. */
    freeAt?: (x: number, z: number) => boolean
    /** Model of the crowd seen from the air. */
    zombie?: (() => Promise<GltfResource>) | undefined
    /** The quality in play, the highest without one: without its point lights, only what shines of itself does. */
    quality?: Quality | undefined
  }) {
    this.#zombieModel = zombie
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
  }

  async load(): Promise<this> {
    const solo = this.#system.mode === "solo"
    const [interior, exterior] = await Promise.all([
      this.#models.model(solo ? ASSET_IDS.DROP_HELICOPTER_INTERIOR! : ASSET_IDS.DROP_CARGO_INTERIOR!),
      this.#models.model(solo ? ASSET_IDS.DROP_HELICOPTER_EXTERIOR! : ASSET_IDS.DROP_CARGO_EXTERIOR!),
    ])

    const flare = await this.#models.model(ASSET_IDS.DROP_FLARE!)

    if (solo) {
      const crew = await Promise.all([
        this.#models.rig(),
        this.#models.rig(),
        this.#models.rig(),
      ])
      this.#crew = crew
    } else {
      this.#crew = [await this.#models.rig()]
    }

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

    this.#interior = { ...interior, playing: new Map() }
    this.#exterior = exterior
    this.#craft.add(interior.root, exterior.root)

    for (const member of this.#crew) this.#craft.add(member.root)

    const { zone } = this.#system
    this.#flare = new DropFlare(flare.root, zone)
    this.#models.owned.push(this.#flare)
    this.#sky.add(this.#flare.group)
    const horde = new DropHorde({ zone, heightAt: this.#ground, free: this.#free, model: await this.#zombie() })
    this.#horde = horde
    this.#models.owned.push(horde)
    this.#sky.add(horde.mesh)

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
      rig.tag = this.#models.nameTag(`JOUEUR ${id + 1}`)
      if (rig.tag) rig.root.add(rig.tag)
    }

    this.#rigs.set(id, rig)
    this.#craft.add(rig.root)
  }

  /** `firstPerson`: the view the local player chose, followed under the canopy alone. */
  update(dt: number, actors: readonly DropActor[], look: DropLook, camera: THREE.PerspectiveCamera, firstPerson: boolean) {
    if (!this.loaded) return

    const system = this.#system
    this.#clock += dt
    const { stage } = system.stage(system.localId)
    const hanging = stage === "canopy" || stage === "landing"

    for (const { id } of actors) void this.#addRig(id).catch((error: unknown) => console.warn("Cannot rig", error))

    for (const [id, rig] of this.#rigs) {
      if (id !== system.localId && !actors.some((actor) => actor.id === id)) {
        rig.root.visible = false
      }
    }

    const opening = system.cabinTime < 0
    const at = system.aircraft()
    this.#craft.position.set(at.x, at.y, at.z)
    this.#flyAircraft(dt, opening)
    this.#dressCrew()
    this.#eyes = !opening && !this.#filmed(system.localId) && (!hanging || firstPerson)

    for (const actor of actors) {
      const rig = this.#rigs.get(actor.id)

      if (rig && actor.look && rig.worn !== actor.look) {
        rig.worn = actor.look
        dressSoldier(rig.root, actor.look, this.#models.factory).catch((error: unknown) => console.warn("Cannot dress", error))
      }

      if (rig && actor.skins) {
        this.#models.wearSidearm(rig, actor.skins.pistol).catch((error: unknown) => console.warn("Cannot arm", error))
      }

      this.#place(actor, dt)
    }

    for (const member of this.#crew) member.mixer.update(0)

    this.#flare!.update(system.cabinTime >= DROP[system.mode].flare, this.#clock)
    this.#lights.shine(at, this.#clock, this.#craft.visible)
    this.#showHorde()
    this.#dressAircraft(opening)
    this.group.updateMatrixWorld(true)

    if (system.grounded) return

    const shot = { system, craft: this.#craft, rig: this.#rigs.get(system.localId)!, exit: this.#anchors.get("jump_point")! }
    if (opening) film(shot, camera)
    else if (this.#filmed(system.localId)) follow(shot, look, camera)
    // Hanging under the canopy, the player who chose the third person sees themselves.
    else if (hanging && !firstPerson) chase(shot, look, camera)
    else see(shot, look, camera)
    // A short cut through black around the boarding and at the start.
    this.fade = Math.max(0, 1 - system.time / 0.8, 1 - Math.abs(system.cabinTime) / 0.5)
  }

  #flyAircraft(dt: number, opening: boolean) {
    const interior = this.#interior!
    const exterior = this.#exterior!
    const system = this.#system
    const solo = system.mode === "solo"
    const t = system.cabinTime
    interior.root.visible = !opening

    for (const member of this.#crew) member.root.visible = !opening

    const loop = (model: Model, name: string, speed = 1) => {
      const action = model.actions.get(name)

      if (!action) return

      action.setLoop(THREE.LoopRepeat, Infinity)
      action.timeScale = speed
      action.play()
    }
    const hold = (model: Model, name: string, since: number, speed = 1) => {
      const action = model.actions.get(name)

      if (!action) return
      if (since < 0) {
        action.stop()
        return
      }

      action.play()
      action.paused = true
      action.time = Math.min(since * speed, action.getClip().duration - 1e-4)
    }

    if (opening) {
      for (const name of ["flight", "rotor_spin", "propellers_spin"]) {
        loop(exterior, name)
      }
    } else if (solo) {
      loop(interior, "straps_sway")
      loop(interior, "pilot_controls")
      hold(interior, "jump_light_red", system.light === "green" ? -1 : 1)
      hold(interior, "jump_light_green", system.light === "green" ? 1 : -1)
      hold(interior, "door_open", t - DROP.solo.door - 0.45, 1.5)
    } else {
      loop(interior, "cabin_shake")

      for (const light of ["red", "orange", "green"]) {
        hold(interior, `light_${light}_on`, system.light === light ? 1 : -1)
      }

      hold(interior, "ramp_open", t - DROP.online.orange)
    }

    exterior.mixer.update(dt)
    interior.mixer.update(dt)
  }

  /** Seen from outside, the cabin gets its aircraft around it. */
  #dressAircraft(opening: boolean) {
    const exterior = this.#exterior!.root
    const around = !opening && this.#filmed(this.#system.localId)
    exterior.visible = opening || around
    exterior.position.set(0, 0, 0)
    // The shell and its door would hide the cabin and who leaps out of it.
    exterior.traverse((part) => {
      if (/^(hull|fuselage|door_side|ramp)$/.test(part.name)) {
        part.visible = !around
      }
    })
    const door = exterior.getObjectByName("jump_point")
    const exit = this.#anchors.get("jump_point")

    if (around && door && exit) {
      exterior.position.copy(exit.position).sub(door.position)
    }
  }

  #dressCrew() {
    const system = this.#system
    const t = system.cabinTime

    if (system.mode === "solo") {
      const [pilot, copilot, master] = this.#crew

      for (const [rig, seat] of [
        [pilot!, "seat_pilot"],
        [copilot!, "seat_copilot"],
      ] as const) {
        this.#atAnchor(rig, seat)
        pose(rig, "pilot_fly", t + (seat === "seat_pilot" ? 0 : 1.7), true)
        this.#models.showSidearm(rig, false)
        rig.pack!.visible = false
      }

      this.#atAnchor(master!, "seat_jumpmaster")
      const sinceDoor = t - DROP.solo.door
      const sinceGo = t - DROP.solo.green
      if (sinceGo >= 0 && sinceGo < 1.6) pose(master!, "give_go", sinceGo, false)
      else if (sinceDoor >= 0 && sinceDoor < 1.8) {
        pose(master!, "door_open", sinceDoor, false)
      } else if (t >= DROP.solo.flare && t < DROP.solo.flare + 3.2) {
        pose(master!, "talk", t, true)
      } else pose(master!, "idle", t, true)
      this.#models.showSidearm(master!, false)
      return
    }

    const [master] = this.#crew
    master!.root.position.set(-1.6, 0, 5.4)
    master!.root.rotation.set(0, -Math.PI / 2 - 0.6, 0)
    const sinceGo = t - DROP.online.green
    if (sinceGo >= 0 && sinceGo < 1.6) pose(master!, "give_go", sinceGo, false)
    else if (t >= DROP.online.flare && t < DROP.online.flare + 3.2) {
      pose(master!, "talk", t, true)
    } else pose(master!, "idle", t, true)
    this.#models.showSidearm(master!, false)
  }

  #atAnchor(rig: Rig, name: string) {
    const anchor = this.#anchors.get(name)

    if (!anchor) return

    rig.root.position.copy(anchor.position)
    rig.root.rotation.set(0, anchor.yaw, 0)
  }

  /** Stand one player where their stage puts them. */
  #place({ id, position }: DropActor, dt: number) {
    const rig = this.#rigs.get(id)
    const jumper = this.#system.jumpers.get(id)

    if (!rig || !jumper) return

    const system = this.#system
    const solo = system.mode === "solo"
    const { stage, t } = system.stage(id)
    const local = id === system.localId
    const airborne = stage === "freefall" || stage === "canopy" || stage === "landing"
    const parent = airborne || stage === "landed" ? this.#sky : this.#craft
    if (rig.root.parent !== parent) parent.add(rig.root)
    // The others walk the land as their usual views once down.
    rig.root.visible = system.cabinTime >= 0 && stage !== "landed" && (local || !system.grounded || airborne)
    rig.root.scale.setScalar(airborne ? SOLDIER_SCALE : 1)

    const seatName = solo ? "seat_player" : `seat_${String(jumper.seat + 1).padStart(2, "0")}`
    const seat = this.#anchors.get(seatName)
    const exit = this.#anchors.get("jump_point")

    if (!seat || !exit) return

    const stood = seat.position.clone().addScaledVector(new THREE.Vector3(-Math.sin(seat.yaw), 0, -Math.cos(seat.yaw)), STAND_STEP)
    // Alone there is no line: a step to the door, past the jumpmaster.
    const spot = solo
      ? stood.clone().lerp(exit.position, SOLO_DOOR_STEP).setY(stood.y)
      : new THREE.Vector3(0, 0, (DROP.line.front - DROP.line.gap * system.lineIndex(id)) * UNIT)
    const clock = system.cabinTime + id * 0.7
    const set = (at: THREE.Vector3, yaw: number) => {
      rig.root.position.copy(at)
      rig.root.rotation.set(0, yaw, 0)
    }

    if (stage === "seated") {
      set(seat.position, seat.yaw)
      const restless = Math.floor(clock / 7) % 2 === 1
      pose(rig, restless ? "sit_look_around" : "sit_idle", clock, true)
    } else if (stage === "standing") {
      set(seat.position, seat.yaw)
      pose(rig, "sit_stand_up", t, false)
    } else if (stage === "queued") {
      const along = smooth(t / (solo ? TO_DOOR : TO_LINE))
      const to = spot.clone().sub(stood)
      const moving = along < 1 && to.length() > 0.2
      set(stood.clone().lerp(spot, along), solo ? doorYaw(spot, exit.position) : moving ? Math.atan2(-to.x, -to.z) : Math.PI)
      pose(rig, moving ? "walk" : "queue_idle", t, true)
    } else if (stage === "running") {
      const along = t / system.runSeconds(id)
      const from = spot
      const to = exit.position.clone().sub(from)
      set(from.clone().lerp(exit.position, along), Math.atan2(-to.x, -to.z))
      pose(rig, "run", t, true)
    } else if (stage === "exiting") {
      set(this.#leap(exit, t / DROP.jumpExit), exit.yaw)
      pose(rig, "jump_exit", t, false)
    } else if (airborne) {
      const out = local ? system.airPosition(this.#groundBelow())! : position
      const at = new THREE.Vector3(out.x, out.y, out.z)
      // The fall starts where the leap ended, not inside the aircraft.
      if (local && stage === "freefall" && t < LEAVE) {
        at.addScaledVector(this.#leap(exit, 1), SOLDIER_SCALE * (1 - smooth(t / LEAVE)))
      }

      set(at, 0)
      if (stage === "freefall") pose(rig, "freefall_star", t, true)
      else if (stage === "canopy") {
        if (t < 1.4) pose(rig, "parachute_open", t, false)
        else this.#glide(rig, out.x, t, dt)
      } else pose(rig, "parachute_land", t, false)
    }

    this.#openChute(rig, stage, t)
    const onBoard = stage === "seated" || stage === "standing" || stage === "queued"
    this.#models.showSidearm(rig, onBoard)
    rig.pack!.visible = !(stage === "canopy" || stage === "landing")
    const eyes = local && this.#eyes
    rig.goggles!.visible = !eyes && !(stage === "seated" && system.light === "red")
    if (rig.head) rig.head.visible = !eyes
    // So close to the eyes, the lines and risers are beams across the view.
    const hanging = eyes && (stage === "canopy" || stage === "landing")

    rig.chute!.root.traverse((part) => {
      if (/^(lines$|riser_)/.test(part.name)) part.visible = !hanging
    })
    rig.mixer.update(0)
  }

  /** Where the leap through the door has got to, in the aircraft. */
  #leap(exit: Anchor, along: number) {
    return exit.position
      .clone()
      .addScaledVector(new THREE.Vector3(-Math.sin(exit.yaw), 0, -Math.cos(exit.yaw)), along * 2.4)
      .setY(exit.position.y - along * along * 1.2)
  }

  /** From the jump until the canopy opens, the player is seen from outside. */
  #filmed(id: number) {
    const { stage } = this.#system.stage(id)

    if (stage === "freefall") return true

    const jumped = this.#system.jumpers.get(id)?.jumpedAt ?? null
    return jumped !== null && (stage === "standing" || stage === "running" || stage === "exiting")
  }

  /** Hanging under the canopy, leaning into the turns. */
  #glide(rig: Rig, x: number, t: number, dt: number) {
    const before = rig.glide
    const side = before && dt > 0 ? (x - before.x) / dt : 0
    const turn = Math.abs(side) < TURN_SPEED ? null : side > 0 ? "parachute_turn_right" : "parachute_turn_left"
    const turning = turn ? (before?.turning ?? 0) + dt : 0
    rig.glide = { x, turning }
    if (turn) pose(rig, turn, turning, true)
    else pose(rig, "parachute_idle", t, true)
  }

  #groundBelow() {
    const { x, z } = this.#system.target()
    return this.#ground(x, z)
  }

  #openChute(rig: Rig, stage: DropStage, t: number) {
    const chute = rig.chute!
    chute.root.visible = stage === "canopy" || stage === "landing"

    if (!chute.root.visible) return

    const holder = chute as Model & { current?: THREE.AnimationAction | null }
    if (stage === "landing") pose(holder, "collapse", t - 0.45, false)
    else if (t < 1.4) pose(holder, "deploy", t, false)
    else pose(holder, "sway", t, true)
    chute.mixer.update(0)
  }

  /** The real zombie for the crowd, or nothing: boxes stand in for it. */
  async #zombie() {
    try {
      const gltf = await this.#zombieModel?.()
      return gltf ? bakeZombie(gltf.scene, gltf.animations ?? []) : null
    } catch (error) {
      console.warn(error)
      return null
    }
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
    return this.#horde?.near(point, min, max) ?? []
  }

  /** Stays until the squad is down: the wave takes over in the same frame. */
  #showHorde() {
    const system = this.#system
    const ground = this.#groundBelow()
    const at = system.airPosition(ground)
    const landed = system.stage(system.localId).stage === "landed"
    this.#horde!.mesh.visible = true
    this.#horde!.update(this.#clock, landed || !at ? 0 : at.y - ground)
  }

  /** Everyone is down: only the flare stays, to light the zone. */
  clear() {
    this.#craft.visible = false
    this.loaded = false

    for (const rig of this.#rigs.values()) rig.root.visible = false

    this.#flare?.clear()

    if (this.#horde) this.#horde.mesh.visible = false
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
    this.#crew = []
    this.group.removeFromParent()
  }
}
