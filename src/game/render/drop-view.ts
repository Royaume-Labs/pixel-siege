/*
 * Stages the arrival: the aircraft and who is on board, the fall, the
 * parachutes and the flare, and the camera that films it. Read-only over the
 * drop system.
 */
import * as THREE from 'three'

import { DROP } from '../data/drop.ts'
import { PLAYER_DIMENSIONS } from '../entities/player/player-state.ts'
import { dressSoldier } from './soldier-look.ts'
import type { SoldierLook } from '../data/wardrobe.ts'
import { heldWeapon } from './arm-weapon.ts'
import { ASSET_IDS } from './asset-registry.ts'
import { bakeZombie, DropHorde } from './drop-horde.ts'
import type { GltfResource } from './model-loader.ts'
import { mergeStatic } from './merge-static.ts'
import type {
  DropStage,
  DropSystem,
  Point,
} from '../systems/drop/drop-system.ts'
import type { ModelSource } from './model-factory.ts'

/** Height of the soldier as exported, in metres. */
const SCALE = PLAYER_DIMENSIONS.height / 2.05
const UNIT = 1 / 16
/** How far `sit_stand_up` carries the soldier forward. */
const STAND_STEP = 7.4 * UNIT
/** Seconds to walk from the bench to the spot in the line. */
const TO_LINE = 1.6
const TO_DOOR = 0.7
/** Share of the way to the door walked by a lone player once up. */
const SOLO_DOOR_STEP = 0.55
/** How far a head turns, seated or hanging under the canopy. */
export const DROP_HEAD_TURN = 1.75
/** The camera at the door, in model units out of it, aside and up. */
const DOOR_SHOT = { out: 5.5, side: 2.2, up: 2.2 }
/** The camera behind a falling player, in metres. */
const CHASE = { back: 3.6, up: 1.8 }
/** Seconds for the fall to leave the door behind. */
const LEAVE = 1.2
const SMOKE = 36
/** Lateral metres per second that count as steering under the canopy. */
const TURN_SPEED = 2.5

export interface DropLook {
  yaw: number
  pitch: number
}

export interface DropActor {
  /** What the player's soldier wears. */
  look?: SoldierLook
  id: number
  /** Where this player is said to be, once out of the aircraft. */
  position: Point
}

interface Model {
  root: THREE.Object3D
  mixer: THREE.AnimationMixer
  actions: Map<string, THREE.AnimationAction>
}

interface Rig extends Model {
  current: THREE.AnimationAction | null
  chute: Model | null
  pack: THREE.Object3D | null
  goggles: THREE.Object3D | null
  head: THREE.Object3D | null
  tag: THREE.Sprite | null
  pistol: THREE.Object3D | null
  /** Last lateral place under the canopy, and when the turn started. */
  glide: { x: number; turning: number } | null
  /** The look its meshes currently show. */
  worn?: SoldierLook
}

interface Anchor {
  position: THREE.Vector3
  yaw: number
}

/** Set a clip at a time of its own: the same frame for the same instant. */
function pose(
  target: { actions: Model['actions']; current?: THREE.AnimationAction | null },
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
  action.time = loop
    ? ((time % duration) + duration) % duration
    : Math.min(Math.max(0, time), duration - 1e-4)
}

const smooth = (t: number) => {
  const v = Math.min(1, Math.max(0, t))
  return v * v * (3 - 2 * v)
}

export class DropView {
  readonly group = new THREE.Group()
  loaded = false
  disposed = false
  /** 1 hides the whole frame: cuts between shots. */
  fade = 1
  #factory: ModelSource
  #system: DropSystem
  #ground: (x: number, z: number) => number
  /** Flies with the aircraft; model units, soldier sized. */
  #craft = new THREE.Group()
  #sky = new THREE.Group()
  #interior: (Model & { playing: Map<string, THREE.AnimationAction> }) | null =
    null
  #exterior: Model | null = null
  #crew: Rig[] = []
  #rigs = new Map<number, Rig>()
  #loadingRigs = new Set<number>()
  #flare: THREE.Object3D | null = null
  #smoke: THREE.Sprite[] = []
  #horde: DropHorde | null = null
  #free: (x: number, z: number) => boolean
  #zombieModel: (() => Promise<GltfResource>) | undefined
  #anchors = new Map<string, Anchor>()
  #lamp = new THREE.PointLight(0xff3020, 6, 14, 1.2)
  #fill = new THREE.PointLight(0x9fb4d8, 2.2, 16, 1.1)
  #glow = new THREE.PointLight(0xff5a2a, 18, 60, 1.4)
  #owned: { dispose(): void }[] = []
  #clock = 0

  constructor({
    modelFactory,
    system,
    heightAt,
    freeAt = () => true,
    zombie,
  }: {
    modelFactory: ModelSource
    system: DropSystem
    heightAt: (x: number, z: number) => number
    /** Open ground, where the zombies seen from the air may stand. */
    freeAt?: (x: number, z: number) => boolean
    /** Model of the crowd seen from the air. */
    zombie?: (() => Promise<GltfResource>) | undefined
  }) {
    this.#zombieModel = zombie
    this.#factory = modelFactory
    this.#system = system
    this.#ground = heightAt
    this.#free = freeAt
    this.group.name = 'arrival'
    this.#craft.scale.setScalar(SCALE)
    this.group.add(this.#craft, this.#sky)
    this.group.visible = false
  }

  async load(): Promise<this> {
    const solo = this.#system.mode === 'solo'
    const [interior, exterior] = await Promise.all([
      this.#model(
        solo
          ? ASSET_IDS.DROP_HELICOPTER_INTERIOR!
          : ASSET_IDS.DROP_CARGO_INTERIOR!,
      ),
      this.#model(
        solo
          ? ASSET_IDS.DROP_HELICOPTER_EXTERIOR!
          : ASSET_IDS.DROP_CARGO_EXTERIOR!,
      ),
    ])
    const flare = await this.#model(ASSET_IDS.DROP_FLARE!)
    if (solo) {
      const crew = await Promise.all([this.#rig(), this.#rig(), this.#rig()])
      this.#crew = crew
    } else {
      this.#crew = [await this.#rig()]
    }
    await this.#addRig(this.#system.localId)
    if (this.disposed) return this

    interior.root.updateMatrixWorld(true)
    interior.root.traverse((node) => {
      if (!/^(seat_|jump_point)/.test(node.name)) return
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(
        node.getWorldQuaternion(new THREE.Quaternion()),
      )
      this.#anchors.set(node.name, {
        position: node.getWorldPosition(new THREE.Vector3()),
        yaw: Math.atan2(-forward.x, -forward.z),
      })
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
      this.#owned.push(material)
    })
    for (const model of [interior, exterior]) {
      const clips = [...model.actions.values()].map((a) => a.getClip())
      this.#owned.push(...mergeStatic(model.root, clips))
    }
    this.#interior = { ...interior, playing: new Map() }
    this.#exterior = exterior
    this.#craft.add(interior.root, exterior.root)
    this.#craft.add(this.#lamp, this.#fill)
    this.#lamp.position.set(0, 2.6, solo ? 0 : 5)
    this.#fill.position.set(0, 2.2, solo ? -0.4 : -1)
    for (const member of this.#crew) this.#craft.add(member.root)

    const { zone } = this.#system
    this.#flare = flare.root
    flare.root.scale.setScalar(SCALE * 3)
    flare.root.position.set(zone.x, zone.y, zone.z)
    this.#glow.position.set(zone.x, zone.y + 2.5, zone.z)
    this.#sky.add(flare.root, this.#glow)
    this.#makeSmoke()
    const horde = new DropHorde({
      zone,
      heightAt: this.#ground,
      free: this.#free,
      model: await this.#zombie(),
    })
    this.#horde = horde
    this.#owned.push(horde)
    this.#sky.add(horde.mesh)

    this.group.visible = true
    this.loaded = true
    return this
  }

  async #model(id: string): Promise<Model> {
    const instance = await this.#factory.create(id, {
      castShadow: false,
      receiveShadow: false,
    })
    const mixer = new THREE.AnimationMixer(instance.object)
    this.#owned.push({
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

  async #rig(): Promise<Rig> {
    const soldier = await this.#model(ASSET_IDS.PLAYER_SOLDIER!)
    const [pack, goggles, gun, chute] = await Promise.all([
      this.#model(ASSET_IDS.DROP_PARACHUTE_PACK!),
      this.#model(ASSET_IDS.DROP_NIGHT_VISION_GOGGLES!),
      heldWeapon('pistol', this.#factory),
      this.#model(ASSET_IDS.DROP_PARACHUTE!),
    ])
    const { root } = soldier
    await dressSoldier(root, {}, this.#factory)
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
      this.#owned.push(gun)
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

  async #addRig(id: number) {
    if (this.#rigs.has(id) || this.#loadingRigs.has(id)) return
    this.#loadingRigs.add(id)
    const rig = await this.#rig()
    this.#loadingRigs.delete(id)
    if (this.disposed) return
    if (id !== this.#system.localId) {
      rig.tag = this.#nameTag(`JOUEUR ${id + 1}`)
      if (rig.tag) rig.root.add(rig.tag)
    }
    this.#rigs.set(id, rig)
    this.#craft.add(rig.root)
  }

  /** The name of a teammate, over their head. */
  #nameTag(text: string): THREE.Sprite | null {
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
    this.#owned.push(map, material)
    const sprite = new THREE.Sprite(material)
    sprite.position.set(0, 2.45, 0)
    sprite.scale.set(1.1, 0.21, 1)
    return sprite
  }

  /** A round soft puff: a bare sprite is a square. */
  #puffMap(): THREE.Texture | null {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const context = canvas.getContext('2d')
    if (!context) return null
    const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32)
    fade.addColorStop(0.35, '#fff')
    fade.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = fade
    context.fillRect(0, 0, 64, 64)
    const map = new THREE.CanvasTexture(canvas)
    this.#owned.push(map)
    return map
  }

  #makeSmoke() {
    const material = new THREE.SpriteMaterial({
      map: this.#puffMap(),
      color: 0xd8583a,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
    this.#owned.push(material)
    for (let i = 0; i < SMOKE; i++) {
      const puff = new THREE.Sprite(material)
      this.#smoke.push(puff)
      this.#sky.add(puff)
    }
  }

  update(
    dt: number,
    actors: readonly DropActor[],
    look: DropLook,
    camera: THREE.PerspectiveCamera,
  ) {
    if (!this.loaded) return
    const system = this.#system
    this.#clock += dt
    for (const { id } of actors) void this.#addRig(id)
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
    for (const actor of actors) {
      const rig = this.#rigs.get(actor.id)
      if (rig && actor.look && rig.worn !== actor.look) {
        rig.worn = actor.look
        dressSoldier(rig.root, actor.look, this.#factory).catch(
          (error: unknown) => console.warn('Cannot dress', error),
        )
      }
      this.#place(actor, dt)
    }
    for (const member of this.#crew) member.mixer.update(0)
    this.#burnFlare()
    this.#showHorde()
    this.#dressAircraft(opening)
    this.group.updateMatrixWorld(true)
    if (system.grounded) return
    if (opening) this.#film(camera)
    else if (this.#filmed(system.localId)) this.#follow(look, camera)
    else this.#see(look, camera)
    // A short cut through black around the boarding and at the start.
    this.fade = Math.max(
      0,
      1 - system.time / 0.8,
      1 - Math.abs(system.cabinTime) / 0.5,
    )
  }

  #flyAircraft(dt: number, opening: boolean) {
    const interior = this.#interior!
    const exterior = this.#exterior!
    const system = this.#system
    const solo = system.mode === 'solo'
    const t = system.cabinTime
    interior.root.visible = !opening
    for (const member of this.#crew) member.root.visible = !opening
    this.#lamp.visible = this.#fill.visible = !opening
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
      for (const name of ['flight', 'rotor_spin', 'propellers_spin']) {
        loop(exterior, name)
      }
    } else if (solo) {
      loop(interior, 'straps_sway')
      loop(interior, 'pilot_controls')
      hold(interior, 'jump_light_red', system.light === 'green' ? -1 : 1)
      hold(interior, 'jump_light_green', system.light === 'green' ? 1 : -1)
      hold(interior, 'door_open', t - DROP.solo.door - 0.45, 1.5)
    } else {
      loop(interior, 'cabin_shake')
      for (const light of ['red', 'orange', 'green']) {
        hold(interior, `light_${light}_on`, system.light === light ? 1 : -1)
      }
      hold(interior, 'ramp_open', t - DROP.online.orange)
    }
    this.#lamp.color.setHex(
      { red: 0xff2a1a, orange: 0xff9a1a, green: 0x2cff55 }[system.light],
    )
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
    const door = exterior.getObjectByName('jump_point')
    const exit = this.#anchors.get('jump_point')
    if (around && door && exit) {
      exterior.position.copy(exit.position).sub(door.position)
    }
  }

  #dressCrew() {
    const system = this.#system
    const t = system.cabinTime
    if (system.mode === 'solo') {
      const [pilot, copilot, master] = this.#crew
      for (const [rig, seat] of [
        [pilot!, 'seat_pilot'],
        [copilot!, 'seat_copilot'],
      ] as const) {
        this.#atAnchor(rig, seat)
        pose(rig, 'pilot_fly', t + (seat === 'seat_pilot' ? 0 : 1.7), true)
        rig.pistol!.visible = false
        rig.pack!.visible = false
      }
      this.#atAnchor(master!, 'seat_jumpmaster')
      const sinceDoor = t - DROP.solo.door
      const sinceGo = t - DROP.solo.green
      if (sinceGo >= 0 && sinceGo < 1.6)
        pose(master!, 'give_go', sinceGo, false)
      else if (sinceDoor >= 0 && sinceDoor < 1.8) {
        pose(master!, 'door_open', sinceDoor, false)
      } else if (t >= DROP.solo.flare && t < DROP.solo.flare + 3.2) {
        pose(master!, 'talk', t, true)
      } else pose(master!, 'idle', t, true)
      master!.pistol!.visible = false
      return
    }
    const [master] = this.#crew
    master!.root.position.set(-1.6, 0, 5.4)
    master!.root.rotation.set(0, -Math.PI / 2 - 0.6, 0)
    const sinceGo = t - DROP.online.green
    if (sinceGo >= 0 && sinceGo < 1.6) pose(master!, 'give_go', sinceGo, false)
    else if (t >= DROP.online.flare && t < DROP.online.flare + 3.2) {
      pose(master!, 'talk', t, true)
    } else pose(master!, 'idle', t, true)
    master!.pistol!.visible = false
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
    const solo = system.mode === 'solo'
    const { stage, t } = system.stage(id)
    const local = id === system.localId
    const airborne =
      stage === 'freefall' || stage === 'canopy' || stage === 'landing'
    const parent = airborne || stage === 'landed' ? this.#sky : this.#craft
    if (rig.root.parent !== parent) parent.add(rig.root)
    // The others walk the land as their usual views once down.
    rig.root.visible =
      system.cabinTime >= 0 &&
      stage !== 'landed' &&
      (local || !system.grounded || airborne)
    rig.root.scale.setScalar(airborne ? SCALE : 1)

    const seatName = solo
      ? 'seat_player'
      : `seat_${String(jumper.seat + 1).padStart(2, '0')}`
    const seat = this.#anchors.get(seatName)
    const exit = this.#anchors.get('jump_point')
    if (!seat || !exit) return
    const stood = seat.position
      .clone()
      .addScaledVector(
        new THREE.Vector3(-Math.sin(seat.yaw), 0, -Math.cos(seat.yaw)),
        STAND_STEP,
      )
    // Alone there is no line: a step to the door, past the jumpmaster.
    const spot = solo
      ? stood.clone().lerp(exit.position, SOLO_DOOR_STEP).setY(stood.y)
      : new THREE.Vector3(
          0,
          0,
          (DROP.line.front - DROP.line.gap * system.lineIndex(id)) * UNIT,
        )
    const clock = system.cabinTime + id * 0.7
    const set = (at: THREE.Vector3, yaw: number) => {
      rig.root.position.copy(at)
      rig.root.rotation.set(0, yaw, 0)
    }
    if (stage === 'seated') {
      set(seat.position, seat.yaw)
      const restless = Math.floor(clock / 7) % 2 === 1
      pose(rig, restless ? 'sit_look_around' : 'sit_idle', clock, true)
    } else if (stage === 'standing') {
      set(seat.position, seat.yaw)
      pose(rig, 'sit_stand_up', t, false)
    } else if (stage === 'queued') {
      const along = smooth(t / (solo ? TO_DOOR : TO_LINE))
      const to = spot.clone().sub(stood)
      const moving = along < 1 && to.length() > 0.2
      set(
        stood.clone().lerp(spot, along),
        solo
          ? this.#doorYaw(spot, exit.position)
          : moving
            ? Math.atan2(-to.x, -to.z)
            : Math.PI,
      )
      pose(rig, moving ? 'walk' : 'queue_idle', t, true)
    } else if (stage === 'running') {
      const along = t / system.runSeconds(id)
      const from = spot
      const to = exit.position.clone().sub(from)
      set(from.clone().lerp(exit.position, along), Math.atan2(-to.x, -to.z))
      pose(rig, 'run', t, true)
    } else if (stage === 'exiting') {
      set(this.#leap(exit, t / DROP.jumpExit), exit.yaw)
      pose(rig, 'jump_exit', t, false)
    } else if (airborne) {
      const out = local ? system.airPosition(this.#groundBelow())! : position
      const at = new THREE.Vector3(out.x, out.y, out.z)
      // The fall starts where the leap ended, not inside the aircraft.
      if (local && stage === 'freefall' && t < LEAVE) {
        at.addScaledVector(this.#leap(exit, 1), SCALE * (1 - smooth(t / LEAVE)))
      }
      set(at, 0)
      if (stage === 'freefall') pose(rig, 'freefall_star', t, true)
      else if (stage === 'canopy') {
        if (t < 1.4) pose(rig, 'parachute_open', t, false)
        else this.#glide(rig, out.x, t, dt)
      } else pose(rig, 'parachute_land', t, false)
    }
    this.#openChute(rig, stage, t)
    const onBoard =
      stage === 'seated' || stage === 'standing' || stage === 'queued'
    rig.pistol!.visible = onBoard
    rig.pack!.visible = !(stage === 'canopy' || stage === 'landing')
    const eyes = local && !this.#filmed(id)
    rig.goggles!.visible =
      !eyes && !(stage === 'seated' && system.light === 'red')
    if (rig.head) rig.head.visible = !eyes
    // Hanging, the eyes sit among the shoulders and arms: only the canopy shows.
    const hanging = eyes && (stage === 'canopy' || stage === 'landing')
    for (const part of rig.root.children) {
      if (part !== rig.chute!.root) part.visible = !hanging
    }
    // So close to the eyes, a riser is a black slab.
    rig.chute!.root.traverse((part) => {
      if (part.name.startsWith('riser_')) part.visible = !hanging
    })
    rig.mixer.update(0)
  }

  /** Where the leap through the door has got to, in the aircraft. */
  #leap(exit: Anchor, along: number) {
    return exit.position
      .clone()
      .addScaledVector(
        new THREE.Vector3(-Math.sin(exit.yaw), 0, -Math.cos(exit.yaw)),
        along * 2.4,
      )
      .setY(exit.position.y - along * along * 1.2)
  }

  /** From the jump until the canopy opens, the player is seen from outside. */
  #filmed(id: number) {
    const { stage } = this.#system.stage(id)
    if (stage === 'freefall') return true
    const jumped = this.#system.jumpers.get(id)?.jumpedAt ?? null
    return (
      jumped !== null &&
      (stage === 'standing' || stage === 'running' || stage === 'exiting')
    )
  }

  /** The heading from a spot of the cabin to the door. */
  #doorYaw(from: THREE.Vector3, door: THREE.Vector3) {
    return Math.atan2(from.x - door.x, from.z - door.z)
  }

  /** Hanging under the canopy, leaning into the turns. */
  #glide(rig: Rig, x: number, t: number, dt: number) {
    const before = rig.glide
    const side = before && dt > 0 ? (x - before.x) / dt : 0
    const turn =
      Math.abs(side) < TURN_SPEED
        ? null
        : side > 0
          ? 'parachute_turn_right'
          : 'parachute_turn_left'
    const turning = turn ? (before?.turning ?? 0) + dt : 0
    rig.glide = { x, turning }
    if (turn) pose(rig, turn, turning, true)
    else pose(rig, 'parachute_idle', t, true)
  }

  #groundBelow() {
    const { x, z } = this.#system.target()
    return this.#ground(x, z)
  }

  #openChute(rig: Rig, stage: DropStage, t: number) {
    const chute = rig.chute!
    chute.root.visible = stage === 'canopy' || stage === 'landing'
    if (!chute.root.visible) return
    const holder = chute as Model & { current?: THREE.AnimationAction | null }
    if (stage === 'landing') pose(holder, 'collapse', t - 0.45, false)
    else if (t < 1.4) pose(holder, 'deploy', t, false)
    else pose(holder, 'sway', t, true)
    chute.mixer.update(0)
  }

  #burnFlare() {
    const system = this.#system
    const lit = system.cabinTime >= DROP[system.mode].flare
    this.#flare!.visible = this.#glow.visible = lit
    const { zone } = system
    this.#smoke.forEach((puff, index) => {
      puff.visible = lit
      const age = (this.#clock * 0.18 + index / SMOKE) % 1
      const size = 1 + age * 7
      puff.scale.set(size, size, 1)
      puff.position.set(
        zone.x + Math.sin(index * 2.4) * age * 3 + age * age * 9,
        zone.y + 0.8 + age * 26,
        zone.z + Math.cos(index * 1.7) * age * 3,
      )
    })
    this.#glow.intensity = 18 + Math.sin(this.#clock * 23) * 6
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
  hordeNear(point: { x: number; z: number }, min: number, max: number) {
    return this.#horde?.near(point, min, max) ?? []
  }

  /** Stays until the squad is down: the wave takes over in the same frame. */
  #showHorde() {
    const system = this.#system
    const ground = this.#groundBelow()
    const at = system.airPosition(ground)
    const landed = system.stage(system.localId).stage === 'landed'
    this.#horde!.mesh.visible = true
    this.#horde!.update(this.#clock, landed || !at ? 0 : at.y - ground)
  }

  /** A drone circles the aircraft, closes in and goes through its side. */
  #film(camera: THREE.PerspectiveCamera) {
    const system = this.#system
    const u = system.time / system.opening
    const solo = system.mode === 'solo'
    const length = (solo ? 20 : 34) * SCALE
    const centre = this.#craft.position
      .clone()
      .add(new THREE.Vector3(0, (solo ? 2 : 5) * SCALE, 0))
    const close = smooth((u - 0.8) / 0.2)
    const angle = -2.5 + u * 4
    const radius = length * (1.15 - 0.35 * smooth(u / 0.8)) * (1 - close * 0.93)
    camera.position.set(
      centre.x + Math.sin(angle) * radius,
      centre.y + length * (0.45 - 0.35 * smooth(u)) * (1 - close),
      centre.z + Math.cos(angle) * radius,
    )
    camera.lookAt(centre)
  }

  /** Facing the door while the player leaps, then behind them as they fall. */
  #follow(look: DropLook, camera: THREE.PerspectiveCamera) {
    const rig = this.#rigs.get(this.#system.localId)!
    const { stage, t } = this.#system.stage(this.#system.localId)
    const exit = this.#anchors.get('jump_point')!
    const body = rig.root
      .getWorldPosition(new THREE.Vector3())
      .add(new THREE.Vector3(0, PLAYER_DIMENSIONS.height * 0.55, 0))
    const out = new THREE.Vector3(-Math.sin(exit.yaw), 0, -Math.cos(exit.yaw))
    const door = this.#craft.localToWorld(
      exit.position
        .clone()
        .addScaledVector(out, DOOR_SHOT.out)
        .add(new THREE.Vector3(-out.z, 0, out.x).multiplyScalar(DOOR_SHOT.side))
        .add(new THREE.Vector3(0, DOOR_SHOT.up, 0)),
    )
    if (stage !== 'freefall') {
      camera.position.copy(door)
      camera.lookAt(body)
      return
    }
    const orbit = new THREE.Euler(
      Math.min(0.6, Math.max(-0.9, look.pitch)),
      look.yaw,
      0,
      'YXZ',
    )
    const chase = new THREE.Vector3(0, CHASE.up, CHASE.back)
      .applyEuler(orbit)
      .add(body)
    const leaving = smooth(t / LEAVE)
    camera.position.lerpVectors(door, chase, leaving)
    // Only the start of the fall is still seen from the aircraft.
    camera.lookAt(body.add(new THREE.Vector3(0, -0.6 * leaving, 0)))
  }

  /** Through the eyes of the local player. */
  #see(look: DropLook, camera: THREE.PerspectiveCamera) {
    const rig = this.#rigs.get(this.#system.localId)!
    const { stage, t } = this.#system.stage(this.#system.localId)
    const head = rig.head ?? rig.root
    const eye = head.getWorldPosition(new THREE.Vector3())
    const bodyYaw = rig.root.rotation.y
    let yaw = bodyYaw
    let pitch = 0
    let turn = look.yaw
    if (stage === 'standing' && this.#system.mode === 'solo') {
      // Away from the jumpmaster, who sits right in front of this seat.
      const door = this.#anchors.get('jump_point')!.position
      const towards = this.#doorYaw(rig.root.position, door) - bodyYaw
      yaw += towards * smooth(t / DROP.standUp)
    }
    if (stage === 'seated' || stage === 'standing' || stage === 'queued') {
      turn = Math.min(DROP_HEAD_TURN, Math.max(-DROP_HEAD_TURN, turn))
      pitch = -0.08
    } else if (stage === 'canopy' || stage === 'landing') {
      turn = Math.min(DROP_HEAD_TURN, Math.max(-DROP_HEAD_TURN, turn))
      pitch = -0.35
    }
    yaw += turn
    pitch = Math.min(1.35, Math.max(-1.45, pitch + look.pitch))
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    camera.position.set(
      eye.x - Math.sin(yaw) * 0.14,
      eye.y + 0.17,
      eye.z - Math.cos(yaw) * 0.14,
    )
  }

  /** Everyone is down: only the flare stays, to light the zone. */
  clear() {
    this.#craft.visible = false
    this.loaded = false
    for (const rig of this.#rigs.values()) rig.root.visible = false
    for (const puff of this.#smoke) puff.visible = false
    if (this.#horde) this.#horde.mesh.visible = false
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.loaded = false
    for (const owned of this.#owned) owned.dispose()
    this.#owned = []
    this.#rigs.clear()
    this.#crew = []
    this.group.removeFromParent()
  }
}
