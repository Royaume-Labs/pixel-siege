/* The zombies the local player killed, gathered wave by wave into one report. */

import type { KillDetail, PlayerKill } from "@/shared/types/telemetry"

export interface KillReport {
  /** Zombies killed, by kind: the public counters of the game. */
  kills: Record<string, number>
  /** The same kills, told apart by the weapon, the quarter and the critical blow. */
  details: KillDetail[]
}

/** Gathers the kills of the player until a report is taken out. */
export const createKillReport = () => {
  const kills = new Map<string, number>()
  const lines = new Map<string, KillDetail>()

  return {
    add({ kind, weapon, zone, critical }: PlayerKill) {
      kills.set(kind, (kills.get(kind) ?? 0) + 1)

      const key = `${kind}|${weapon}|${zone}|${critical}`
      const line = lines.get(key)

      if (line) line.count += 1
      else lines.set(key, { kind, weapon, zone, critical, count: 1 })
    },
    /** The kills gathered so far, or `null` when there is none: what is taken out is forgotten. */
    take(): KillReport | null {
      const report = {
        kills: Object.fromEntries(kills),
        details: [...lines.values()],
      }

      kills.clear()
      lines.clear()

      return Object.keys(report.kills).length ? report : null
    },
  }
}
