import { describe, expect, it } from "vitest"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import { parseSettings } from "@/engine/game/use-settings"

describe("parseSettings", () => {
  it("falls back to the defaults on unreadable data", () => {
    expect(parseSettings("")).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings("null")).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings("{oops")).toEqual(DEFAULT_SETTINGS)
  })

  it("keeps valid values and rejects the others", () => {
    const { display, audio } = parseSettings(
      JSON.stringify({
        display: { fov: 500, quality: "ultra", blood: false },
        audio: { master: "12" },
      }),
    )

    expect(display).toMatchObject({ fov: 100, quality: "auto", blood: false })
    expect(audio.master).toBe(80)
  })

  it("keeps the quality the player chose, auto or a tier", () => {
    const quality = (value: unknown) =>
      parseSettings(
        JSON.stringify({
          display: { quality: value },
        }),
      ).display.quality

    expect(quality("auto")).toBe("auto")
    expect(quality("low")).toBe("low")
    expect(quality("potato")).toBe("auto")
  })

  it("does not give a new action a key the player already uses", () => {
    const { bindings } = parseSettings(
      JSON.stringify({
        controls: {
          bindings: {
            reload: ["KeyT"],
          },
        },
      }),
    ).controls

    expect(bindings.reload).toEqual(["KeyT"])
    expect(bindings["open-chat"]).toEqual([])
  })

  it("gives the station key its default to an older save, unless that key is taken", () => {
    const saved = (bindings: Record<string, string[]>) =>
      parseSettings(
        JSON.stringify({
          controls: { bindings },
        }),
      ).controls.bindings

    expect(
      saved({
        reload: ["KeyT"],
      })["use-station"],
    ).toEqual(["KeyU"])
    expect(
      saved({
        reload: ["KeyU"],
      })["use-station"],
    ).toEqual([])
    expect(
      saved({
        "use-station": ["KeyK"],
      })["use-station"],
    ).toEqual(["KeyK"])
  })
})
