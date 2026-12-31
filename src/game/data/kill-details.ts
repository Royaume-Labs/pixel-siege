/* The lines of kills of a report: what the server accepts to count them. */

import { ZONE_KINDS, type KillDetail, type ZoneKind } from "@/shared/types/telemetry"
import { WAVES } from "@/game/data/waves"
import { ZOMBIES } from "@/game/data/zombies/index"
import { WEAPONS } from "@/game/data/weapons"

/** A report covers a wave: no line holds more zombies than the greatest horde. */
const MAX_PER_LINE = WAVES.maxCount
/** Weapons times quarters, with and without a critical blow, in a single wave. */
const MAX_LINES = 200

/** The lines of kills of a report, or `null` when one cannot be true. Nothing told is nothing to count. */
export const killDetailsIn = (value: unknown): KillDetail[] | null => {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > MAX_LINES) return null

  const weapons = new Set(WEAPONS.map(({ id }) => id))
  const details: KillDetail[] = []

  for (const entry of value) {
    const { kind, weapon, zone, critical, count } = (entry ?? {}) as Record<string, unknown>

    if (typeof kind !== "string" || !Object.hasOwn(ZOMBIES, kind)) return null
    if (typeof weapon !== "string" || (weapon !== "" && !weapons.has(weapon))) return null
    if (typeof zone !== "string" || !ZONE_KINDS.includes(zone as ZoneKind)) return null
    if (typeof critical !== "boolean") return null
    if (!Number.isInteger(count) || Number(count) < 1 || Number(count) > MAX_PER_LINE) return null

    details.push({ kind, weapon, zone: zone as ZoneKind, critical, count: Number(count) })
  }

  return details
}
