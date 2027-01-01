/*
 * The maps of the game, one for each mode: the mode of a run chooses its map,
 * and nothing else does. A seed never does: the map is the same for everybody.
 * The mode alone is known of the page; the map is handed to the `World`.
 */
import type { MapDefinition } from "@/game/world/map-definition"
import { operationRoyaume } from "@/game/world/royaume/operation-royaume"

/** The modes the game plays, each on its own map. */
export type GameMode = "operation-royaume"

/** The mode every run is played in today. */
export const DEFAULT_MODE: GameMode = "operation-royaume"

const BY_MODE: Readonly<Record<GameMode, MapDefinition>> = Object.freeze({ "operation-royaume": operationRoyaume })

/** Every map of the game, in the order its modes were added. */
export const MAPS: readonly MapDefinition[] = Object.freeze(Object.values(BY_MODE))

/** The map a mode is played on. */
export const mapForMode = (mode: GameMode): MapDefinition => BY_MODE[mode]
