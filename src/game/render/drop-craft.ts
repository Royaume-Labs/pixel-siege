/*
 * The aircraft of the arrival: the clips of its cabin and of its shell as it
 * flies, the shell dressed around the cabin as the camera sees it, and its
 * crew posed at their posts.
 */
import * as THREE from "three"

import { DROP } from "@/game/data/drop"
import { pose, type Craft, type Anchor, type Rigging, type Model, type Rig } from "@/game/render/drop-rigs"
import type { DropSystem } from "@/game/systems/drop/drop-system"

const loop = (model: Model, name: string, speed = 1) => {
  const action = model.actions.get(name)

  if (!action) return

  action.setLoop(THREE.LoopRepeat, Infinity)
  action.timeScale = speed
  action.play()
}

/** A clip held at the moment the drop system has reached; before it starts, stopped. */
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

/** Plays the clips of the cabin and of its shell as the aircraft flies. `opening`: the shot from outside, before the cabin is seen. */
export const flyCraft = ({ system }: Rigging, dt: number, opening: boolean, { interior, exterior, master, pilots }: Craft) => {
  const solo = system.mode === "solo"
  const t = system.cabinTime
  interior.root.visible = !opening

  for (const member of [master, ...(pilots ?? [])]) member.root.visible = !opening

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

/** Seen from outside, the cabin gets its aircraft around it: the shell moved so that its door meets the cabin's, its hull and door hidden. */
export const dressShell = (system: DropSystem, opening: boolean, exterior: Model, exit: Anchor | null) => {
  const shell = exterior.root
  const around = !opening && filmed(system, system.localId)
  shell.visible = opening || around
  shell.position.set(0, 0, 0)
  // The shell and its door would hide the cabin and who leaps out of it.
  shell.traverse((part) => {
    if (/^(hull|fuselage|door_side|ramp)$/.test(part.name)) {
      part.visible = !around
    }
  })
  const door = shell.getObjectByName("jump_point")

  if (around && door && exit) {
    shell.position.copy(exit.position).sub(door.position)
  }
}

/** From the jump until the canopy opens, the player is seen from outside. */
export const filmed = (system: DropSystem, id: number) => {
  const { stage } = system.stage(id)

  if (stage === "freefall") return true

  const jumped = system.jumpers.get(id)?.jumpedAt ?? null
  return jumped !== null && (stage === "standing" || stage === "running" || stage === "exiting")
}

const atAnchor = (arrival: Rigging, rig: Rig, name: string) => {
  const anchor = arrival.anchors.get(name)

  if (!anchor) return

  rig.root.position.copy(anchor.position)
  rig.root.rotation.set(0, anchor.yaw, 0)
}

/** The crew at their posts: in solo the pilot and the copilot fly and the jumpmaster gives the go, opens the door and talks; aboard a plane the jumpmaster alone. */
export const poseCrew = (arrival: Rigging, { master, pilots }: Pick<Craft, "master" | "pilots">) => {
  const system = arrival.system
  const t = system.cabinTime

  if (system.mode === "solo" && pilots) {
    for (const [index, seat] of ["seat_pilot", "seat_copilot"].entries()) {
      const pilot = pilots[index]
      atAnchor(arrival, pilot, seat)
      pose(pilot, "pilot_fly", t + (index === 0 ? 0 : 1.7), true)
      arrival.sidearm(pilot, false)
      pilot.pack.visible = false
    }

    atAnchor(arrival, master, "seat_jumpmaster")
    const sinceDoor = t - DROP.solo.door
    const sinceGo = t - DROP.solo.green
    if (sinceGo >= 0 && sinceGo < 1.6) pose(master, "give_go", sinceGo, false)
    else if (sinceDoor >= 0 && sinceDoor < 1.8) {
      pose(master, "door_open", sinceDoor, false)
    } else if (t >= DROP.solo.flare && t < DROP.solo.flare + 3.2) {
      pose(master, "talk", t, true)
    } else pose(master, "idle", t, true)
    arrival.sidearm(master, false)
    return
  }

  master.root.position.set(-1.6, 0, 5.4)
  master.root.rotation.set(0, -Math.PI / 2 - 0.6, 0)
  const sinceGo = t - DROP.online.green
  if (sinceGo >= 0 && sinceGo < 1.6) pose(master, "give_go", sinceGo, false)
  else if (t >= DROP.online.flare && t < DROP.online.flare + 3.2) {
    pose(master, "talk", t, true)
  } else pose(master, "idle", t, true)
  arrival.sidearm(master, false)
}
