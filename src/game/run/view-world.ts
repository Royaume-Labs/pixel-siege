/*
 * The map of a run and the sky over it: drawn through the view its id names,
 * its fog worn by the scene, followed by the eye, and filmed once the king
 * has fallen.
 */

import { KingZombie } from "@/game/entities/enemy/zombies/index"
import { filedModel } from "@/game/render/asset-registry"
import { aimMapCamera, wearMapLook } from "@/game/render/map-look"
import type { MapView, MapViewSources } from "@/game/render/map-view"
import { focusAt, type Focus, type Liberation, type Liberated } from "@/game/render/liberation"
import { SkyView } from "@/game/render/sky-view"
import { standRange, type StandingRange } from "@/game/run/map-range"
import { atmosphereAt } from "@/game/world/environment/atmosphere"
import type { Game } from "@/game/core/game"
import type { MapViewMaker } from "@/game/render/map-views"
import type { GltfResource } from "@/game/render/model-loader"
import type { Vec3 } from "@/game/weapons/types"
import type { Player } from "@/game/entities/player/player"

/** Stands for the enemies of a game without a system of them: one list for all. */
const NO_ENEMIES: readonly never[] = Object.freeze([])

/** What the run holds of its map: read by the arrival, the sound and the interface. */
export interface WorldViews {
  /** The map of the run, once its drawing stands in the scene. */
  world: MapView | null
  /** Resolves once the map is drawn, or when it cannot be: `worldLoadError` then says why. `null` where nothing draws. */
  worldReady: Promise<unknown> | null
  /** Whether the map is drawn: the arrival waits for it, and a run that cannot draw it does not start. */
  worldShown: boolean
  worldLoadError: unknown
  sky: SkyView | null
  /** Hour and light of the sky, as last drawn. */
  atmosphere: ReturnType<typeof atmosphereAt> | null
}

/** What the run keeps for its map from one frame to the next. */
export interface WorldState {
  /** The run the map is being drawn for: another one, or none, and what loads is no longer wanted. */
  run: object | null
  /** The shooting range of the map, its lever and its targets, while the map stands. */
  range: StandingRange | null
  /** The throne of the map, as the liberation backs away from it: set at the start of a run, read when the king has fallen. */
  focus: Focus
  liberation: Liberation
  /** The map and the sky the liberation paints, as they are: kept from one frame to the next. */
  painted: (Liberated | null)[]
}

/** Loader of the models of the map, by folder and by the name of a part: `royaume` a part of the map, `enemies` a zombie. None without a browser; the manager of the game caches what it loaded once. */
const mapModels = (game: Game): MapViewSources["model"] | null => {
  const { assetManager, drawn } = game

  if (!drawn || !assetManager) return null

  // The cache of the manager is typed `unknown`: a model is what it holds for a model's id.
  return (folder, name) => assetManager.load(filedModel(assetManager, `${folder}/${name}`)) as Promise<GltfResource>
}

/**
 * Draws the map of the run through the view its id names. The map keeps its
 * own light or goes by the cycle of the day: the two lights of the renderer
 * stand for that cycle alone. The view loads in its own time: the run waits
 * for `worldReady`, and a run that left meanwhile shows nothing of it.
 */
export const showWorld = (views: WorldViews, state: WorldState, game: Game, make: MapViewMaker | null) => {
  const { map } = game.world

  if (!game.sceneManager || !map || !make) return

  const run = (state.run = {})
  // Between two runs nothing is drawn: the lights may come or go without a program built twice.
  game.renderer?.showOwnLights?.(map.sky.kind === "cycle")
  if (map.sky.kind === "cycle") showSky(views, game)

  const model = mapModels(game)
  const camera = game.cameraManager

  if (!model || !camera) {
    views.worldLoadError = new Error("No models to draw the map with")
    views.worldReady = Promise.resolve()
    return
  }

  views.worldReady = make({ model, shadows: game.quality.shadowMapSize }).then(
    (view) => {
      // The run left while the map loaded: nothing of it is shown.
      if (state.run !== run) return view.dispose()
      standWorld(views, state, game, view)
    },
    (error: unknown) => {
      if (state.run === run) views.worldLoadError = error
    },
  )
}

/** The map stands in the scene: its fog, its film and its first image under the loading screen, where the card takes it and its shadows are baked. */
const standWorld = (views: WorldViews, state: WorldState, game: Game, view: MapView) => {
  const { renderer, cameraManager } = game
  // The camera left while the map loaded: nothing is left to look at it.
  if (!cameraManager) return view.dispose()

  views.world = view
  game.sceneManager?.add(view.group)
  if (renderer) wearMapLook(renderer, view)
  view.setDrawDistance(game.quality.drawDistance)
  if (view.drawsFixtures) game.fixtures?.drawn()
  if (view.range) state.range = standRange(game, view.range)

  const camera = cameraManager.camera
  if (!aimMapCamera(game, view, camera)) followSurroundings(views, game)
  renderer?.render(cameraManager)
  views.worldShown = true
  game.views.warmUp()
}

/**
 * The sky is stood with the run and drawn once at once: it sets the tone and
 * turns the shadows on, which every shader is built after, the warm-up included.
 */
const showSky = (views: WorldViews, game: Game) => {
  // No sky over the map seen from above: it would hide it in fog.
  const { renderer, cameraManager, overview } = game

  if (!renderer?.sunLight || !cameraManager || overview) return

  views.sky = new SkyView()
  game.sceneManager?.add(views.sky.group)
  updateSky(views, game)
}

const updateSky = (views: WorldViews, game: Game) => {
  const { renderer, cameraManager } = game

  if (!views.sky || !renderer || !cameraManager) return

  const sky = atmosphereAt(game.time, game.forcedHour)
  views.atmosphere = sky
  views.sky.update(sky, renderer, cameraManager.camera, game.time)
}

/** The map and the sky around the camera: the map keeps what the eye is near enough for, and releases the rest. Seen from above, the map stands as it was drawn. */
export const followSurroundings = (views: WorldViews, game: Game) => {
  const camera = game.cameraManager?.camera
  const world = views.world

  if (world && camera && !game.overview) world.update(game.time, camera.position)
  // The fog of the map is the one the scene wears, as its drawing shortens and as it is freed.
  const fog = game.renderer?.fog

  if (world && fog) {
    fog.color.copy(world.fog.color)
    fog.density = world.fog.density
  }

  updateSky(views, game)
}

/** Films the freed kingdom once the king is down; `true` while it does. */
export const liberate = (state: WorldState, game: Game, dt: number) => {
  const camera = game.cameraManager?.camera

  if (!camera || !game.world.map) return false

  // Looked for in place: a list of the enemies, or a closure, made each frame would be garbage at once.
  let king = false

  for (const enemy of game.enemySystem?.enemies ?? NO_ENEMIES) {
    if (enemy instanceof KingZombie && enemy.alive) {
      king = true
      break
    }
  }

  state.painted[0] = game.views.world
  state.liberation.update(dt, king, camera, state.painted)
  return state.liberation.filming
}

/** Where the map of the run puts its focus, as the liberation backs away from it. */
export const focusWorld = (state: WorldState, game: Game) => {
  const { map } = game.world
  if (map) focusAt(map.boss, game.world.heightAt(map.boss.throne.x, map.boss.throne.z), state.focus)
}

/** The lever of the shooting range within the reach of the player, as the interface shows it; `null` by none. */
export const rangePrompt = (state: WorldState, player: Player) => state.range?.prompt(player) ?? null

/** The shot of the local player at the targets of the range: its points, 0 for a miss or without a range. */
export const rangeShot = (state: WorldState, from: Vec3, to: Vec3) => state.range?.shot(from, to) ?? 0

/** The range goes with the map it stood on. */
export const closeRange = (state: WorldState) => {
  state.range?.close()
  state.range = null
}
