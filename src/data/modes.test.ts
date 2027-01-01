import { describe, expect, it } from "vitest"
import { WAVES } from "@/game/data/waves"
import { MODES, MODE_LIST, facesOf, mapOf, modeOf, modesFor, previewOf } from "@/data/modes"

describe("the modes of the game", () => {
  it("let the kingdom be played alone, the other two with others only", () => {
    expect(modesFor("solo").map((mode) => mode.id)).toEqual(["kingdom"])
    expect(modesFor("multiplayer").map((mode) => mode.id)).toEqual(["kingdom", "rapid", "duel"])
    expect(MODES.rapid.solo).toBe(false)
    expect(MODES.duel.solo).toBe(false)
  })

  it("hold in the kingdom as many waves as a run holds, thirty in the temple, none against other players", () => {
    expect(MODES.kingdom.waves).toBe(WAVES.total)
    expect(MODES.kingdom.waves).toBe(500)
    expect(MODES.rapid.waves).toBe(30)
    expect(MODES.duel.waves).toBeNull()
    expect(MODES.rapid.maps[0]?.name).toBe("Temple Zeta")
    expect(MODES.rapid.maps[0]?.playable).toBe("500 m × 500 m")
    expect(MODES.kingdom.maps[0]?.playable).toBe("1 km × 1 km")
  })

  it("draw the map of the duel among three, the others on their one map", () => {
    expect(MODES.duel.drawn).toBe(true)
    expect(MODES.duel.maps.map((map) => map.name)).toEqual(["Opération Eclipse", "Opération Atlantis", "Opération Voidcore"])
    expect(mapOf(MODES.duel)).toBeNull()
    expect(mapOf(MODES.kingdom)?.name).toBe("Le Royaume")
    expect(MODES.kingdom.drawn).toBe(false)
  })

  it("say of every map its ground, its theme and what stands there", () => {
    for (const mode of MODE_LIST) {
      expect(mode.maps.length, mode.id).toBeGreaterThan(0)
      for (const map of mode.maps) {
        expect(map.id, map.name).toMatch(/^[a-z-]+$/)
        expect(map.playable, map.name).toMatch(/m/)
        expect(map.theme.length, map.name).toBeGreaterThan(0)
        expect(map.environment.length, map.name).toBeGreaterThan(0)
      }
    }
  })

  it("find the picture and the six faces of every map where its files stand", () => {
    for (const mode of MODE_LIST) {
      for (const map of mode.maps) {
        expect(previewOf(map), map.name).toBe(`/assets/maps/previews/${map.id}.webp`)
        expect(facesOf(map), map.name).toHaveLength(6)
      }
    }
    expect(previewOf(MODES.rapid.maps[0]!)).toBe("/assets/maps/previews/temple-zeta.webp")
    expect(facesOf(MODES.rapid.maps[0]!)[0]).toBe("/assets/maps/panoramas/temple-zeta/panorama_0.webp")
  })

  it("fall back to the kingdom for a name they do not know", () => {
    expect(modeOf("nowhere")).toBe(MODES.kingdom)
    expect(modeOf("rapid")).toBe(MODES.rapid)
  })
})
