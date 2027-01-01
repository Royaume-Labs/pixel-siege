/*
 * The drawings of the maps of the game, by the id of their `MapDefinition`.
 * The run asks for the drawing of its map here, and nowhere else knows which
 * view draws which map.
 */
import type { MapView, MapViewSources } from "@/game/render/map-view"
import { RoyaumeView } from "@/game/render/royaume/royaume-view"
import { royaumeFixtures } from "@/game/world/royaume/operation-royaume"
import { MAP_ID } from "@/game/world/royaume/config"

export type MapViewMaker = (sources: MapViewSources) => Promise<MapView>

const BY_ID: Readonly<Record<string, MapViewMaker>> = Object.freeze({
  [MAP_ID]: (sources) => RoyaumeView.load(sources, royaumeFixtures),
})

/** How the map of `id` is drawn; `null` for a map nobody draws. */
export const mapViewOf = (id: string): MapViewMaker | null => BY_ID[id] ?? null
