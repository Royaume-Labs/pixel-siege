/*
 * The sound of the maps of the game, by the id of their `MapDefinition`. The
 * run asks here for the sound of its map: what it computes behind the loading
 * screen, what it starts on the audio of the game, and what the ground is made
 * of where a shot ends.
 */
import type { Material } from "@/game/data/sounds"
import { MAP_ID } from "@/game/world/royaume/config"
import { surfaceAt, type Point, type Surface } from "@/game/systems/audio/royaume/places"
import { prepareSounds } from "@/game/systems/audio/royaume/synth"
import { RoyaumeSound, type SoundEvent } from "@/game/systems/audio/royaume/royaume-sound"

/** What the game drives of the sound of a map, once it is started. */
export interface MapSound {
  /** Builds the sound on the audio it was given: nothing sounds before. */
  start(): void
  /** The ear moved: the wind and what surrounds follow. `turn` as `rotation.y`: 0 looks north. */
  update(dt: number, at: Point, turn: number): void
  /** Where the feet of the player are: their steps and landings follow. */
  walk(dt: number, x: number, y: number, z: number, standing: boolean): void
  /** What happened in the map: a pane that broke, a door, a gate, a gate that slammed. */
  play(what: SoundEvent, at: Point & { style?: number }): void
  dispose(): void
}

/** The context of the game and one of its buses: the sound of a map makes no context of its own. */
export interface MapAudioOutput {
  context: BaseAudioContext
  output: AudioNode
}

export interface MapSoundDefinition {
  /** Computes every sound of the map, once a page: behind a loading screen, it takes about a second. */
  prepare(): void
  create(audio: MapAudioOutput): MapSound
  /** What a foot or a shot meets at a point, the feet of who stands there being at `feetY`. */
  materialAt(x: number, feetY: number, z: number): Material
}

/** The surfaces of Operation Royaume as the impacts of the game know them: asphalt is a hard stone, a tiled floor too. */
const MATERIALS: Readonly<Record<Surface, Material>> = Object.freeze({ grass: "grass", stone: "stone", asphalt: "stone", wood: "wood", tile: "stone" })

const BY_ID: Readonly<Record<string, MapSoundDefinition>> = Object.freeze({
  [MAP_ID]: {
    prepare: prepareSounds,
    create: ({ context, output }) => new RoyaumeSound(context, output),
    materialAt: (x, feetY, z) => MATERIALS[surfaceAt(x, feetY, z)],
  },
})

/** The sound of the map of `id`; `null` for a map that has none. */
export const mapSoundOf = (id: string): MapSoundDefinition | null => BY_ID[id] ?? null
