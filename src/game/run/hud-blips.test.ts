import type { HudBlip } from "@/shared/types/hud"
import { describe, expect, it } from "vitest"
import { blipsOf } from "@/game/run/hud-blips"

const player = { x: 100, z: 200 }
const at = (x: number, z: number) => ({
  position: { x, z },
})

describe("the blips of the mini-carte", () => {
  it("are counted from the player, east and south in metres, and show forty-eight metres to an edge", () => {
    const map = blipsOf({
      player,
      others: [],
      enemies: [{ ...at(110, 190), alive: true }],
      king: undefined,
      stations: [],
      into: [],
    })

    expect(map.range).toBe(48)
    expect(map.blips).toEqual([{ x: 10, z: -10, kind: "enemy" }])
  })

  it("mark the players still standing, the enemies, the king apart, the stations and the beacon as an objective", () => {
    const king = { ...at(100, 100), alive: true }
    const map = blipsOf({
      player,
      others: [
        { ...at(90, 200), alive: true },
        { ...at(95, 205), alive: false },
      ],
      enemies: [
        { ...at(130, 230), alive: true },
        { ...at(120, 220), alive: false },
        king,
      ],
      king,
      stations: [
        { x: 104, z: 196, kind: "supply" },
        { x: 100, z: 260, kind: "beacon" },
      ],
      into: [],
    })

    expect(map.blips).toEqual([
      { x: -10, z: 0, kind: "player" },
      { x: 30, z: 30, kind: "enemy" },
      { x: 0, z: -100, kind: "boss" },
      { x: 4, z: -4, kind: "station" },
      { x: 0, z: 60, kind: "objective" },
    ])
  })

  it("serve the same list and the same blips again from one snapshot to the next", () => {
    const into: HudBlip[] = [{ x: 0, z: 0, kind: "enemy" }]
    const first = blipsOf({
      player,
      others: [],
      enemies: [],
      king: undefined,
      stations: [{ x: 1, z: 1, kind: "supply" }],
      into,
    })
    const second = blipsOf({
      player,
      others: [],
      enemies: [],
      king: undefined,
      stations: [{ x: 2, z: 3, kind: "armory" }],
      into,
    })

    expect(first.blips).toBe(into)
    expect(second.blips).toBe(into)
    expect(second.blips[0]).toBe(into[0])
    expect(second.blips).toEqual([{ x: -98, z: -197, kind: "station" }])
    // A shorter run of blips leaves nothing of the snapshot before behind.
    blipsOf({
      player,
      others: [],
      enemies: [],
      king: undefined,
      stations: [],
      into,
    })
    expect(into).toHaveLength(0)
  })
})
