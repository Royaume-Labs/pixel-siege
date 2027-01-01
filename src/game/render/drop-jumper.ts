/*
 * Where each jumper stands through the arrival: on their seat, in the line,
 * at the door, in the air and under the canopy, as the drop system says of
 * their stage.
 */
import * as THREE from "three"

import { DROP } from "@/game/data/drop"
import { playerOfSeat } from "@/game/net/seats"
import { doorYaw } from "@/game/render/drop-camera"
import { LEAVE, pose, smooth, SOLDIER_SCALE, type Anchor, type Rigging, type Model, type Rig } from "@/game/render/drop-rigs"
import type { DropStage, Point } from "@/game/systems/drop/drop-system"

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

/** What places a jumper, beyond what the arrival hands: where a jumper hangs in the air and where they sit in the aircraft, and where the camera stands. */
export interface Placing extends Rigging {
  parents: {
    sky: THREE.Group
    craft: THREE.Group
  }
  /** The door: `null` on an aircraft whose cabin names none. */
  exit: Anchor | null
  /** Whether the local player looks through their own eyes this frame. */
  eyes: boolean
  /** The ground under the zone they fall to. */
  groundBelow: number
}

/** Where the leap through the door has got to, in the aircraft. */
const leap = (exit: Anchor, along: number) => {
  return exit.position
    .clone()
    .addScaledVector(new THREE.Vector3(-Math.sin(exit.yaw), 0, -Math.cos(exit.yaw)), along * 2.4)
    .setY(exit.position.y - along * along * 1.2)
}

/** Hanging under the canopy, leaning into the turns. */
const glide = (rig: Rig, x: number, t: number, dt: number) => {
  const before = rig.glide
  const side = before && dt > 0 ? (x - before.x) / dt : 0
  const turn = Math.abs(side) < TURN_SPEED ? null : side > 0 ? "parachute_turn_right" : "parachute_turn_left"
  const turning = turn ? (before?.turning ?? 0) + dt : 0
  rig.glide = { x, turning }
  if (turn) pose(rig, turn, turning, true)
  else pose(rig, "parachute_idle", t, true)
}

const openChute = (rig: Rig, stage: DropStage, t: number) => {
  const chute = rig.chute
  chute.root.visible = stage === "canopy" || stage === "landing"

  if (!chute.root.visible) return

  const holder = chute as Model & { current?: THREE.AnimationAction | null }
  if (stage === "landing") pose(holder, "collapse", t - 0.45, false)
  else if (t < 1.4) pose(holder, "deploy", t, false)
  else pose(holder, "sway", t, true)
  chute.mixer.update(0)
}

/** Stand one player where their stage puts them. `position`: where their machine says they are, once out of the aircraft. */
export const placeJumper = (
  placing: Placing,
  {
    id,
    position,
  }: {
    id: number
    position: Point
  },
  rig: Rig | undefined,
  dt: number,
) => {
  const { system, anchors, sidearm, parents, exit, eyes, groundBelow } = placing
  const jumper = system.jumpers.get(id)

  if (!rig || !jumper) return

  const solo = system.mode === "solo"
  const { stage: at, t } = system.stage(id)
  const local = id === system.localId
  const airborne = at === "freefall" || at === "canopy" || at === "landing"
  const parent = airborne || at === "landed" ? parents.sky : parents.craft
  if (rig.root.parent !== parent) parent.add(rig.root)
  // The others walk the land as their usual views once down.
  rig.root.visible = system.cabinTime >= 0 && at !== "landed" && (local || !system.grounded || airborne)
  rig.root.scale.setScalar(airborne ? SOLDIER_SCALE : 1)

  const seatName = solo ? "seat_player" : `seat_${String(playerOfSeat(jumper.seat)).padStart(2, "0")}`
  const seat = anchors.get(seatName)

  if (!seat || !exit) return

  const stood = seat.position.clone().addScaledVector(new THREE.Vector3(-Math.sin(seat.yaw), 0, -Math.cos(seat.yaw)), STAND_STEP)
  // Alone there is no line: a step to the door, past the jumpmaster.
  const spot = solo
    ? stood.clone().lerp(exit.position, SOLO_DOOR_STEP).setY(stood.y)
    : new THREE.Vector3(0, 0, (DROP.line.front - DROP.line.gap * system.lineIndex(id)) * UNIT)
  const clock = system.cabinTime + id * 0.7
  const set = (place: THREE.Vector3, yaw: number) => {
    rig.root.position.copy(place)
    rig.root.rotation.set(0, yaw, 0)
  }

  if (at === "seated") {
    set(seat.position, seat.yaw)
    const restless = Math.floor(clock / 7) % 2 === 1
    pose(rig, restless ? "sit_look_around" : "sit_idle", clock, true)
  } else if (at === "standing") {
    set(seat.position, seat.yaw)
    pose(rig, "sit_stand_up", t, false)
  } else if (at === "queued") {
    const along = smooth(t / (solo ? TO_DOOR : TO_LINE))
    const to = spot.clone().sub(stood)
    const moving = along < 1 && to.length() > 0.2
    set(stood.clone().lerp(spot, along), solo ? doorYaw(spot, exit.position) : moving ? Math.atan2(-to.x, -to.z) : Math.PI)
    pose(rig, moving ? "walk" : "queue_idle", t, true)
  } else if (at === "running") {
    const along = t / system.runSeconds(id)
    const from = spot
    const to = exit.position.clone().sub(from)
    set(from.clone().lerp(exit.position, along), Math.atan2(-to.x, -to.z))
    pose(rig, "run", t, true)
  } else if (at === "exiting") {
    set(leap(exit, t / DROP.jumpExit), exit.yaw)
    pose(rig, "jump_exit", t, false)
  } else if (airborne) {
    const air = local ? system.airPosition(groundBelow) : null
    const out = air ?? position
    const placed = new THREE.Vector3(out.x, out.y, out.z)
    // The fall starts where the leap ended, not inside the aircraft.
    if (local && at === "freefall" && t < LEAVE) {
      placed.addScaledVector(leap(exit, 1), SOLDIER_SCALE * (1 - smooth(t / LEAVE)))
    }

    set(placed, 0)
    if (at === "freefall") pose(rig, "freefall_star", t, true)
    else if (at === "canopy") {
      if (t < 1.4) pose(rig, "parachute_open", t, false)
      else glide(rig, out.x, t, dt)
    } else pose(rig, "parachute_land", t, false)
  }

  openChute(rig, at, t)
  const onBoard = at === "seated" || at === "standing" || at === "queued"
  sidearm(rig, onBoard)
  rig.pack.visible = !(at === "canopy" || at === "landing")
  const seen = local && eyes
  rig.goggles.visible = !seen && !(at === "seated" && system.light === "red")
  if (rig.head) rig.head.visible = !seen
  // So close to the eyes, the lines and risers are beams across the view.
  const hanging = seen && (at === "canopy" || at === "landing")

  rig.chute.root.traverse((part) => {
    if (/^(lines$|riser_)/.test(part.name)) part.visible = !hanging
  })
  rig.mixer.update(0)
}
