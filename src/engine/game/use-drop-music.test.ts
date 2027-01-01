// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"

import type { Game } from "@/game/core/game"
import type { DropHud } from "@/shared/types/hud"
import type { Settings } from "@/shared/types/settings"
import { useDropMusic } from "@/engine/game/use-drop-music"

class Track {
  static all: Track[] = []
  readyState = 4
  currentTime = 0
  volume = 1
  preload = ""
  paused = true
  constructor() {
    Track.all.push(this)
  }
  play = vi.fn(() => {
    this.paused = false
    return Promise.resolve()
  })
  pause = () => {
    this.paused = true
  }
  addEventListener() {}
  removeEventListener() {}
}

afterEach(() => vi.unstubAllGlobals())

test("plays the riff in the cabin and the drums the moment of the jump", () => {
  vi.stubGlobal("Audio", Track)
  let jump = () => {}
  const game = {
    ownMusic: false,
    claimOwnMusic() {
      game.ownMusic = true
    },
    events: {
      on: (_: string, listener: () => void) => {
        jump = listener
        return () => {}
      },
    },
  } as unknown as Game
  const audio = { muted: false, master: 100, music: 100 } as Settings["audio"]
  const drop = { light: "green", stage: "seated", opening: false } as DropHud
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const root = createRoot(document.createElement("div"))
  const Hud = ({ hud, held }: { hud: DropHud; held: boolean }) => {
    useDropMusic(game, hud, audio, held)
    return null
  }
  const show = (hud: DropHud, held = false) => act(() => root.render(createElement(Hud, { hud, held })))
  show(drop)
  const [riff, drums] = Track.all
  expect(riff!.paused).toBe(false)
  expect(drums!.paused).toBe(true)

  jump()
  expect(riff!.paused).toBe(true)
  expect(drums!.paused).toBe(false)
  expect(drums!.currentTime).toBe(29.7)

  // Paused: it dies down, stops, then resumes from the same place.
  vi.useFakeTimers()
  show(drop, true)
  vi.advanceTimersByTime(600)
  expect(drums!.volume).toBeCloseTo(0.5)
  expect(drums!.paused).toBe(false)
  vi.advanceTimersByTime(600)
  expect(drums!.paused).toBe(true)
  show(drop)
  expect(drums!.paused).toBe(false)
  expect(drums!.volume).toBe(1)
  expect(drums!.currentTime).toBe(29.7)
  vi.useRealTimers()

  show({ ...drop, stage: "landed" })
  expect(drums!.paused).toBe(true)
})
