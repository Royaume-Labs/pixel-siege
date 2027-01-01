/*
 * Where a player stands, as the ROY pays by level: read only, from what the
 * server keeps. A player whose history was not turned into XP yet is stood
 * from that history, as the conversion will stand them.
 */
import { convertedXp, standingFromXp, type Standing } from "@/game/data/progression"
import { PLAY_MODES } from "@/shared/types/telemetry"
import type { CountersStore, ProfileStore } from "./game-store.ts"

/** The standing of a player, from their progression or, before it is written, from their counters over every mode of play. */
export const standingOf = async (store: ProfileStore & CountersStore, key: string): Promise<Standing> => {
  const row = await store.progress(key)

  if (row?.converted) return standingFromXp(row.xp, row.prestiges)

  const counters = await Promise.all(PLAY_MODES.map((mode) => store.playerCounters(key, mode)))

  return standingFromXp(
    convertedXp({
      bestWave: Math.max(...counters.map(({ bestWave }) => bestWave)),
      runs: counters.reduce((sum, { runs }) => sum + runs, 0),
      kills: counters.reduce((sum, { kills }) => sum + kills, 0),
    }),
    row?.prestiges ?? 0,
  )
}
