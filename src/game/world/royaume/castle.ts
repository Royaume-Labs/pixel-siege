/*
 * The ground inside the castle, as tools/environment/models/castle.py draws it: steps up to
 * the door, one level for the halls, a higher one for the throne.
 */
import { CASTLE } from "@/game/world/royaume/config"

const FLOOR = 3
const clamp = (v: number) => Math.min(1, Math.max(0, v))

/** Metres above the sector, zero outside of the castle. On a flight it is the line of the noses: no step rises over the feet. */
export const castleRise = (worldX: number, worldZ: number) => {
  const x = Math.abs(worldX - CASTLE.x)
  const z = worldZ - CASTLE.z
  if (x > 60 || z > 18 || z < -115) return 0
  if (z > 0) return x < 16 ? FLOOR * clamp((18 - z) / 14) : 0
  if (x < 14 && z < -83) return FLOOR + FLOOR * clamp((-83 - z) / 6)
  if (x < 28.5 && z > -82) return FLOOR
  if (x < 16) return FLOOR
  if (x >= 28.5 && x < 58 && z < -30 && z > -72) return FLOOR

  return x > 39 && x < 49 && z <= -19 && z >= -30 ? FLOOR * clamp((-19 - z) / 10) : 0
}
