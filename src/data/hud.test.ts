import { describe, expect, it } from "vitest"
import { HUD_PRESETS, HUD_PRESET_ORDER, HUD_ZONES, HUD_ZONE_LABELS, hudHiddenZones } from "@/data/hud"

describe("the dispositions of the HUD", () => {
  it("keep the life, the weapon and the wave in every one, and grow from one to the next", () => {
    for (const id of HUD_PRESET_ORDER) {
      for (const zone of ["wave", "vitals", "weapons"]) expect(HUD_PRESETS[id].zones, `${id} ${zone}`).toContain(zone)
    }
    for (const zone of HUD_PRESETS.minimal.zones) expect(HUD_PRESETS.classic.zones).toContain(zone)
    for (const zone of HUD_PRESETS.classic.zones) expect(HUD_PRESETS.full.zones).toContain(zone)
  })

  it("name every zone a player may move, and the fullest one shows them all", () => {
    expect([...HUD_ZONES].sort()).toEqual(Object.keys(HUD_ZONE_LABELS).sort())
    for (const zone of HUD_ZONES) expect(HUD_PRESETS.full.zones, zone).toContain(zone)
  })

  it("hide what a preset leaves out, the boss bar never", () => {
    expect(hudHiddenZones("minimal")).toEqual(expect.arrayContaining(["compass", "players", "fps", "minimap"]))
    expect(hudHiddenZones("minimal")).not.toContain("boss")
    expect(hudHiddenZones("full")).toEqual([])
    expect(hudHiddenZones("nowhere")).toEqual(hudHiddenZones("classic"))
  })
})
