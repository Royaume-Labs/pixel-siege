// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'

import type { Game } from '../../game/core/game.ts'
import type { DropHud } from '../../shared/types/hud.ts'
import type { Settings } from '../../shared/types/settings.ts'
import { useDropMusic } from './use-drop-music.ts'

class Track {
  static all: Track[] = []
  readyState = 4
  currentTime = 0
  volume = 1
  preload = ''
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

test('plays the riff in the cabin and the drums the moment of the jump', () => {
  vi.stubGlobal('Audio', Track)
  let jump = () => {}
  const game = {
    ownMusic: false,
    events: {
      on: (_: string, listener: () => void) => {
        jump = listener
        return () => {}
      },
    },
  } as unknown as Game
  const audio = { muted: false, master: 100, music: 100 } as Settings['audio']
  const drop = { light: 'green', stage: 'seated', opening: false } as DropHud
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const root = createRoot(document.createElement('div'))
  const Hud = ({ hud }: { hud: DropHud }) => {
    useDropMusic(game, hud, audio)
    return null
  }
  const show = (hud: DropHud) =>
    act(() => root.render(createElement(Hud, { hud })))
  show(drop)
  const [riff, drums] = Track.all
  expect(riff!.paused).toBe(false)
  expect(drums!.paused).toBe(true)

  jump()
  expect(riff!.paused).toBe(true)
  expect(drums!.paused).toBe(false)
  expect(drums!.currentTime).toBe(29.7)

  show({ ...drop, stage: 'landed' })
  expect(drums!.paused).toBe(true)
})
