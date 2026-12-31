import { describe, expect, it, vi } from "vitest"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import type { Game } from "@/game/core/game"
import { applySettings } from "@/game/core/apply-settings"
import { QUALITY } from "@/game/render/quality"

/** A game with what the settings reach, and nothing else. */
const stub = (tier: "high" | "medium" | "low") => {
  const renderer = { setQuality: vi.fn(), adaptive: false }
  const views = { setQuality: vi.fn(), world: null, enemies: null }
  const game = {
    display: DEFAULT_SETTINGS.display,
    audio: null,
    menuMusicOff: false,
    input: { setControls: vi.fn() },
    loop: { maxFps: 0 },
    renderer,
    quality: QUALITY.high,
    gpu: { renderer: "", tier },
    cameraController: null,
    views,
    player: null,
  } as unknown as Game
  return { game, renderer, views }
}

describe("applySettings", () => {
  it("reads the tier from the machine in the auto quality, and lets the resolution follow the frames", () => {
    const { game, renderer, views } = stub("medium")

    applySettings(game, DEFAULT_SETTINGS, 2)

    expect(game.quality).toBe(QUALITY.medium)
    expect(renderer.setQuality).toHaveBeenCalledWith(QUALITY.medium, 2)
    expect(renderer.adaptive).toBe(true)
    // The views of a run under way are told, each doing what the quality asks of it.
    expect(views.setQuality).toHaveBeenCalledWith(QUALITY.medium)
  })

  it("keeps the tier the player chose, whatever the machine, and the resolution still", () => {
    const { game, renderer } = stub("medium")

    applySettings(
      game,
      {
        ...DEFAULT_SETTINGS,
        display: { ...DEFAULT_SETTINGS.display, quality: "high" },
      },
      2,
    )

    expect(game.quality).toBe(QUALITY.high)
    expect(renderer.setQuality).toHaveBeenCalledWith(QUALITY.high, 2)
    expect(renderer.adaptive).toBe(false)
  })

  it("keeps the resolution still where the frames are capped: a cap makes them long on purpose", () => {
    const { game, renderer } = stub("low")

    applySettings(
      game,
      {
        ...DEFAULT_SETTINGS,
        display: { ...DEFAULT_SETTINGS.display, maxFps: 30 },
      },
      1,
    )

    expect(game.quality).toBe(QUALITY.low)
    expect(game.loop.maxFps).toBe(30)
    expect(renderer.adaptive).toBe(false)
  })
})
