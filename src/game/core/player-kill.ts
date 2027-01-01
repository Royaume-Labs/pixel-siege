/*
 * A zombie the local player killed, as the game tells it: alone or hosting,
 * from the death of the zombie; as a guest, from the hit the host will not
 * let stand. Both say the same thing of it, the same way.
 */
import { CORE_EVENTS } from "@/game/core/constants"
import type { EventEmitter } from "@/game/core/event-bus"
import type { Enemy } from "@/game/entities/enemy/enemy"
import { damageSourceOf } from "@/game/weapons/damage"
import type { PlayerKill } from "@/shared/types/telemetry"
import type { World } from "@/game/world/world"

/** A kill is that of the weapon which made it, where it fell: a weapon drawn since is nothing. */
export const killBy = (enemy: Enemy, source: unknown, world: Pick<World, "zoneAt">): PlayerKill => {
  const damage = damageSourceOf(source)

  return {
    kind: enemy.kind,
    weapon: damage?.weaponId ?? "",
    critical: damage?.critical ?? false,
    zone: world.zoneAt(enemy.position.x, enemy.position.z).kind,
  }
}

/** Tells the game of a zombie the local player killed: the weapon that did it, then the kill itself. */
export const reportPlayerKill = (events: EventEmitter, { weapon, ...kill }: PlayerKill) => {
  if (weapon) events.emit(CORE_EVENTS.WEAPON_KILL, { weaponId: weapon })
  events.emit(CORE_EVENTS.PLAYER_KILL, { weapon, ...kill })
}
