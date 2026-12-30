import { zoneAt } from "@/game/world/royaume/zones"
import type { HudSnapshot, HudUpdate } from "@/ui/screens/hud-types"

// A run without waves has nothing to show.
export const NO_RUN = { wave: 0, waveCount: 0, score: 0, kills: 0, ownKills: 0, difficulty: "", seed: "" }

/** The HUD of a run: only what the game publishes, nothing made up. */
export function hudSnapshot(live: HudUpdate, standing?: string): HudSnapshot {
  const {
    heading,
    position,
    health,
    guard,
    stamina,
    hurt,
    dead,
    weapons,
    pickup,
    minimap,
    wholeMap,
    run,
    players,
    playersShown,
    chestInReach,
    swaps,
    credits,
    supplies,
    station,
    life,
    scope,
  } = live
  return {
    scope,
    heading,
    position,
    zone: zoneAt(position.x, position.z),
    dead,
    weapons,
    players,
    playersShown,
    pickup,
    run: run ?? undefined,
    boss: run?.boss,
    announcement: run?.announcement && { ...run.announcement, standing },
    notice: run?.notice ?? null,
    chestInReach,
    swaps,
    credits,
    supplies,
    station,
    life,
    vitals: { health, guard, stamina },
    hurt,
    minimap: { ...minimap, chests: run?.chests ?? [], enemies: run?.enemies ?? [] },
    wholeMap: live.wholeMap ?? null,
    crosshair: { spread: 0.2 },
  }
}
