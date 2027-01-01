/*
 * What a map of the game hands over: its ground, the places it names, what
 * moves in it, where the king waits and where a lost player is set back on
 * their feet. A map is chosen by the mode of the run, never by a seed: the
 * same map stands for everybody. Its drawing and its sound are reached from
 * the layers that draw and listen, through the map's `id`.
 */
import type { ChestStyle } from "@/game/data/loot-models"
import type { Zone } from "@/shared/types/telemetry"
import type { Collider, ColliderBounds } from "@/game/world/collision/collider"
import type { Point } from "@/game/world/world-constants"

/** A box of a map that can stop living, as the panes and the doors do; `projectile` false lets shots through. */
export interface MovingBox extends ColliderBounds {
  alive: boolean
  projectile?: boolean
}

/** What the action key finds within reach: a door to swing, or the lever of a gate to pull; `goal` is 1 when it stands open. */
export interface MapReach {
  door?: { goal: number }
  gate?: { goal: number }
}

/** What happens to what moves in the buildings of a map. */
export type MapSoundEvent = "glass" | "door" | "gate" | "slam"

/**
 * What moves in the buildings of a map, as rules: the game adds `boxes` once
 * to its world and follows their `alive`, draws nothing of them itself.
 */
export interface MapFixtures {
  readonly boxes: readonly MovingBox[]
  near(x: number, z: number, y: number): MapReach | null
  /** The action key: swings the door or pulls the lever in reach; whether anything was. */
  use(x: number, z: number, y: number): boolean
  /** A body that walks into a door opens it. */
  push(x: number, z: number): void
  /** Breaks the first whole pane a shot meets before `reach`. */
  shoot(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, reach: number): unknown
  /** Moves what was asked, by the seconds of a run drawn nowhere: a view animates them itself. */
  update(dt: number): void
  /** Told of what happens, for the sound: heard where it happens, on the machine that decides as on the one that replays. `style` tells a shutter, a portcullis and a gate of oak apart. */
  onEvent(
    what: MapSoundEvent,
    at: {
      x: number
      y: number
      z: number
      style?: number
    },
  ): void
  /** The gate the squad enters by: open at the arrival, shut behind them once a wave is on. */
  readonly entranceOpen: boolean
  /** The gate stands across `z = gateZ`: north of it is inside the walls. */
  readonly gateZ: number
  setEntrance(open: boolean): void
  /** Every door, gate and pane as they stand, in a text short enough to travel; `apply` puts such a state back, everything already in place when `settle`. */
  state(): string
  apply(state: string, settle?: boolean): void
}

/** The ground of a map: how far it reaches and how high it stands under a point. `walkableAt` says where a body may be set down. */
export interface MapTerrain {
  halfExtent: number
  heightAt(x: number, z: number): number
  walkableAt(x: number, z: number): boolean
}

/** What a map's `generate()` hands to the `World`. */
export interface WorldGeneration {
  seedStr: string
  colliders: readonly Collider[]
  /** Player spawn point. */
  spawn: Point
  /** The relief of the map; absent for a flat world. */
  terrain?: MapTerrain | null
}

/** Where the king sleeps, how high his seat stands over the floor, so that the last wave sets him there, and the hall his throne opens to. */
export interface MapBoss {
  readonly throne: Readonly<Point>
  readonly rise: number
  /**
   * The hall of the throne: how far it opens in front of the seat, in metres,
   * and the way it opens to, as a unit vector on the ground. The liberation
   * of the kingdom backs the camera down it, and climbs only past its end.
   */
  readonly hall: {
    readonly length: number
    readonly to: Readonly<Point>
  }
}

/**
 * The light of the sky. A map may keep its own (`fixed`): the cycle of the
 * day and night, `world/environment/atmosphere.ts`, is then left aside; a map
 * that chooses `cycle` goes through its hours as the run goes on.
 */
export type MapSky = { readonly kind: "fixed" } | { readonly kind: "cycle" }

export interface MapDefinition {
  readonly id: string
  /** Bumped whenever the map changes its ground: a save of another version is taken up from a safe place. */
  readonly version: number
  /** Builds the map ahead of the first run: a map that cannot be built is told before a run starts. */
  load(): void
  generate(seed: unknown): WorldGeneration
  readonly boss: MapBoss
  /** Free ground inside the walls, where a player of a save that no longer fits the map stands when a wave is on. */
  readonly resumeInside: Readonly<Point>
  readonly sky: MapSky
  zoneAt(x: number, z: number): Zone
  chestStyleAt(x: number, z: number): ChestStyle
  /** `null` on a map where nothing moves. */
  readonly fixtures: MapFixtures | null
  /**
   * The way toward `target` for a body at `(x, z)` that cannot walk straight
   * to them, as a unit vector in `out`; `false` when the map knows no way.
   * Absent on a map without a grid: the chase stays straight.
   */
  directionAt?(x: number, z: number, target: Readonly<Point>, out: Point): boolean
  /**
   * Whether the map knows a way for a body at `(x, z)` to `target`, as
   * `directionAt` does; `true` all over a map that knows none. Absent without
   * a grid: everywhere is reachable as far as the map knows.
   */
  reaches?(x: number, z: number, target: Readonly<Point>): boolean
  /**
   * Whether the map knows its ways around `target`: `false` where they stand
   * in a place `directionAt` cannot get out of. Absent without a grid.
   */
  knowsWays?(target: Readonly<Point>): boolean
  /**
   * Told once at the opening of every frame the ways are asked in: a map
   * that searches them spreads its searches over the frames. Absent without
   * a grid.
   */
  directionsFrame?(): void
}

/** Whether a generator is a map of the registry, with its places and its rules, and not a world of a test. */
export const isMapDefinition = (generator: unknown): generator is MapDefinition =>
  typeof generator === "object" && generator !== null && "zoneAt" in generator && typeof generator.zoneAt === "function"
