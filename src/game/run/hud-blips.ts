/*
 * What the mini-carte marks, from where the run stands: the other players
 * still standing, the enemies (the king apart), the stations and the beacon.
 * A blip is counted from the player, east and south in metres. Nothing is
 * made per snapshot: the list and its blips serve again from one to the next.
 */
import type { HudBlip, HudMinimap } from "@/shared/types/hud"
import { MINIMAP_RANGE } from "@/game/world/hud-minimap"

type At = {
  x: number
  z: number
}

/** Who stands somewhere in the run: their place is under `position`. */
type Standing = { position: At }

export interface BlipsOf {
  player: At
  /** The other players of the session. */
  others: readonly (Standing & { alive: boolean })[]
  enemies: readonly (Standing & { alive: boolean })[]
  /** The king once he stands: he is marked apart. */
  king: Standing | undefined
  /** The stations of the break, the beacon among them. */
  stations: readonly (At & { kind: string })[]
  /** The list written again: the blips of the snapshot before are reused. */
  into: HudBlip[]
}

/** The mini-carte of the moment, its blips written into `into`: the same list from one snapshot to the next. */
export const blipsOf = ({ player, others, enemies, king, stations, into }: BlipsOf): HudMinimap => {
  let at = 0
  const put = (x: number, z: number, kind: HudBlip["kind"]) => {
    const blip = (into[at] ??= { x: 0, z: 0, kind: "enemy" })
    blip.x = x - player.x
    blip.z = z - player.z
    blip.kind = kind
    at++
  }

  for (const other of others) if (other.alive) put(other.position.x, other.position.z, "player")
  for (const enemy of enemies) {
    if (enemy.alive) put(enemy.position.x, enemy.position.z, enemy === king ? "boss" : "enemy")
  }
  // The beacon calls the wave: an objective. The other stations serve.
  for (const station of stations) put(station.x, station.z, station.kind === "beacon" ? "objective" : "station")

  into.length = at

  return { range: MINIMAP_RANGE, blips: into }
}
