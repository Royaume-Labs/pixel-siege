/* The three ways the arrival is filmed. */
import * as THREE from "three"
import { DROP } from "@/game/data/drop"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import type { DropSystem } from "@/game/systems/drop/drop-system"
import { LEAVE, smooth, SOLDIER_SCALE, type Anchor, type Rig } from "@/game/render/drop-rigs"

/** How far a head turns, on board. */
const DROP_HEAD_TURN = 1.75
/** The camera at the door, in model units out of it, aside and up. */
const DOOR_SHOT = { out: 5.5, side: 2.2, up: 2.2 }
/** The camera behind a falling or hanging player, in metres. */
const CHASE = { back: 3.6, up: 1.8 }
/** How high over the chest the camera under the canopy looks, so the canopy is in frame. */
const CANOPY_AIM = 0.9
/** How far ahead of the head the eye stands, in metres. */
const EYE_AHEAD = 0.14
/** Under the canopy the shoulders are up by the head: further ahead, the body is seen and not walked into. */
const HANGING_EYE_AHEAD = 0.3

export interface DropLook {
  yaw: number
  pitch: number
}

export interface DropShot {
  system: DropSystem
  /** Flies with the aircraft. */
  craft: THREE.Object3D
  /** The local player. */
  rig: Rig
  /** The door, in the aircraft. */
  exit: Anchor
}

/** The heading from a spot of the cabin to the door. */
export const doorYaw = (from: THREE.Vector3, door: THREE.Vector3) => {
  return Math.atan2(from.x - door.x, from.z - door.z)
}

/** A drone circles the aircraft, closes in and goes through its side. */
export const film = (shot: DropShot, camera: THREE.PerspectiveCamera) => {
  const system = shot.system
  const u = system.time / system.opening
  const solo = system.mode === "solo"
  const length = (solo ? 20 : 34) * SOLDIER_SCALE
  const centre = shot.craft.position.clone().add(new THREE.Vector3(0, (solo ? 2 : 5) * SOLDIER_SCALE, 0))
  const close = smooth((u - 0.8) / 0.2)
  const angle = -2.5 + u * 4
  const radius = length * (1.15 - 0.35 * smooth(u / 0.8)) * (1 - close * 0.93)
  camera.position.set(centre.x + Math.sin(angle) * radius, centre.y + length * (0.45 - 0.35 * smooth(u)) * (1 - close), centre.z + Math.cos(angle) * radius)
  camera.lookAt(centre)
}

/** `CHASE` behind a body, around it as the player looks. */
const behind = (body: THREE.Vector3, look: DropLook) => {
  const orbit = new THREE.Euler(Math.min(0.6, Math.max(-0.9, look.pitch)), look.yaw, 0, "YXZ")

  return new THREE.Vector3(0, CHASE.up, CHASE.back).applyEuler(orbit).add(body)
}

/** Facing the door while the player leaps, then behind them as they fall. */
export const follow = (shot: DropShot, look: DropLook, camera: THREE.PerspectiveCamera) => {
  const rig = shot.rig
  const { stage, t } = shot.system.stage(shot.system.localId)
  const exit = shot.exit
  const body = rig.root.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, PLAYER_DIMENSIONS.height * 0.55, 0))
  const out = new THREE.Vector3(-Math.sin(exit.yaw), 0, -Math.cos(exit.yaw))
  const door = shot.craft.localToWorld(
    exit.position
      .clone()
      .addScaledVector(out, DOOR_SHOT.out)
      .add(new THREE.Vector3(-out.z, 0, out.x).multiplyScalar(DOOR_SHOT.side))
      .add(new THREE.Vector3(0, DOOR_SHOT.up, 0)),
  )

  if (stage !== "freefall") {
    camera.position.copy(door)
    camera.lookAt(body)
    return
  }

  const chase = behind(body, look)
  const leaving = smooth(t / LEAVE)
  camera.position.lerpVectors(door, chase, leaving)
  // Only the start of the fall is still seen from the aircraft.
  camera.lookAt(body.add(new THREE.Vector3(0, -0.6 * leaving, 0)))
}

/** Behind the soldier hanging under the canopy, who chose the third person. */
export const chase = (shot: DropShot, look: DropLook, camera: THREE.PerspectiveCamera) => {
  const body = shot.rig.root.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, PLAYER_DIMENSIONS.height * 0.55 + CANOPY_AIM, 0))

  camera.position.copy(behind(body, look))
  camera.lookAt(body)
}

/** Through the eyes of the local player. */
export const see = (shot: DropShot, look: DropLook, camera: THREE.PerspectiveCamera) => {
  const rig = shot.rig
  const { stage, t } = shot.system.stage(shot.system.localId)
  const head = rig.head ?? rig.root
  const eye = head.getWorldPosition(new THREE.Vector3())
  const bodyYaw = rig.root.rotation.y
  const hanging = stage === "canopy" || stage === "landing"
  let yaw = bodyYaw
  let pitch = 0
  let turn = look.yaw

  if (stage === "standing" && shot.system.mode === "solo") {
    // Away from the jumpmaster, who sits right in front of this seat.
    const door = shot.exit.position
    const towards = doorYaw(rig.root.position, door) - bodyYaw
    yaw += towards * smooth(t / DROP.standUp)
  }

  if (stage === "seated" || stage === "standing" || stage === "queued") {
    turn = Math.min(DROP_HEAD_TURN, Math.max(-DROP_HEAD_TURN, turn))
    pitch = -0.08
  } else if (hanging) {
    pitch = -0.35
  }

  yaw += turn
  pitch = Math.min(1.35, Math.max(-1.45, pitch + look.pitch))
  camera.rotation.set(pitch, yaw, 0, "YXZ")
  const ahead = hanging ? HANGING_EYE_AHEAD : EYE_AHEAD
  camera.position.set(eye.x - Math.sin(yaw) * ahead, eye.y + 0.17, eye.z - Math.cos(yaw) * ahead)
}
