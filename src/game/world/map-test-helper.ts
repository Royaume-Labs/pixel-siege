/*
 * A map with nothing built in it, for the runs of the tests: it has the
 * stations, the chests and the ground weapons of a real one, over a flat
 * ground without a wall, and is built in no time.
 */
import type { MapDefinition } from "@/game/world/map-definition"
import { OUTSIDE } from "@/game/world/world"

export const bareMap = (): MapDefinition => ({
  id: "bare",
  version: 1,
  load: () => {},
  generate: (seed) => ({
    seedStr: String(seed),
    colliders: [],
    spawn: { x: 0, z: 0 },
    terrain: {
      halfExtent: 750,
      heightAt: () => 0,
      walkableAt: () => true,
    },
  }),
  boss: {
    throne: { x: 0, z: 0 },
    rise: 0,
    hall: {
      length: 60,
      to: { x: 0, z: 1 },
    },
  },
  resumeInside: { x: 0, z: 0 },
  sky: { kind: "fixed" },
  zoneAt: () => OUTSIDE,
  chestStyleAt: () => "ordinary",
  fixtures: null,
})
