/*
 * The devices of the attachments mounted on the weapons shown in a run: read
 * from where every player looks and what each carries, one weapon a seat, and
 * never made in the loop.
 */
import type * as THREE from "three"

import { MAX_PLAYERS } from "@/game/net/protocol"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import type { Player } from "@/game/entities/player/player"
import type { AttachmentEffectsView, WeaponAim } from "@/game/render/attachment-effects-view"
import type { HeldWeapon } from "@/game/render/shot-effects-view"
import type { Game } from "@/game/core/game"
import type { AttachmentLoadout } from "@/game/weapons/attachments"

const EMPTY_VIEWS: readonly never[] = []

/** A weapon shown with who holds it, as the devices of the attachments read it. Filled from frame to frame, never made in the loop. */
class ShownAim implements WeaponAim {
  x = 0
  y = 0
  z = 0
  yaw = 0
  pitch = 0
  attachments: AttachmentLoadout = {}
  moving = false
  airborne = false
  aiming = false
  /** The weapon as drawn, whose parts are located; `null` when none is shown. */
  drawn: HeldWeapon | null = null

  locate(part: string, out: THREE.Vector3) {
    return this.drawn?.locate(part, out) ?? null
  }
}

/** The aims of a session, one a seat. */
export const shownAims = (): ShownAim[] => Array.from({ length: MAX_PLAYERS }, () => new ShownAim())

/** Reads into `aim` where `who` looks and what they carry, locating the parts of the weapon on `drawn`. */
const aimAt = (aim: ShownAim, who: Player, drawn: HeldWeapon | null) => {
  const { x, y, z } = who.position
  aim.x = x
  aim.y = y + PLAYER_DIMENSIONS.eyeHeight
  aim.z = z
  aim.yaw = who.yaw
  aim.pitch = who.pitch
  aim.attachments = who.weaponry.current?.attachments ?? {}
  aim.moving = who.moving
  aim.airborne = !who.grounded
  aim.aiming = who.handling.aiming
  aim.drawn = drawn
}

/** Draws the beams of the lasers and the lamps mounted on the weapons shown: the player's own, which lights the scene, then the other players'. */
export const showDevices = (view: AttachmentEffectsView, game: Game, own: HeldWeapon, aims: readonly ShownAim[]) => {
  const player = game.player
  if (!player) return

  aimAt(aims[0], player, own)
  let count = 1

  for (const [other, soldier] of game.teammates.views) {
    if (count === aims.length) break

    aimAt(aims[count], other, soldier)
    count++
  }

  const combat = game.combatSystem
  view.update(aims, count, 0, game.world, combat ? combat.collectEnemyViews() : EMPTY_VIEWS)
}
