import { useEffect, useRef } from 'react'

import type { Game } from '../../game/core/game.ts'
import type { DropHud } from '../../shared/types/hud.ts'
import type { Settings } from '../../shared/types/settings.ts'

/** The owner's track, served from their CDN and never from the repository. */
const TRACK = 'https://cdn.gaetanhus.fr/thunderstruck.mp3'
/** First big drum hit: the intro riff is for the cabin, this for the jump. */
const JUMP_AT = 29.7
/** A slow or silent CDN never holds the run longer than this. */
const PATIENCE = 8000
/** The pause menu lets the track die down in this many steps before it stops. */
const FADE_STEPS = 12
const FADE_STEP = 100

type Tracks = {
  riff: HTMLAudioElement
  drums: HTMLAudioElement
}

let shared: Tracks | null = null

/**
 * The same file twice: the drums wait already cued, so the jump only has to
 * press play instead of seeking through a download.
 */
function dropTracks() {
  if (!shared) {
    const riff = new Audio(TRACK)
    const drums = new Audio(TRACK)
    riff.preload = drums.preload = 'auto'
    drums.currentTime = JUMP_AT
    shared = { riff, drums }
  }

  return shared
}

/** Resolves once the track can play through, failed or ran out of time. */
function ready(element: HTMLAudioElement): Promise<void> {
  if (element.readyState >= 4) return Promise.resolve()

  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer)
      element.removeEventListener('canplaythrough', done)
      element.removeEventListener('error', done)
      resolve()
    }
    const timer = setTimeout(done, PATIENCE)
    element.addEventListener('canplaythrough', done)
    element.addEventListener('error', done)
    // A track that failed or was never fetched starts over.
    const { networkState: state } = element
    if (element.error || state === 0 || state === 3) element.load()
  })
}

/** Fetches both cues, to be waited for before the run starts. */
export async function loadDropTrack(): Promise<void> {
  const { riff, drums } = dropTracks()
  await Promise.all([
    ready(riff),
    ready(drums),
  ])
  if (drums.paused) drums.currentTime = JUMP_AT
}

/**
 * Plays the riff from the orange light, then the drums the very frame the
 * player jumps, down to the ground. If the track does not load, the game keeps
 * its own theme.
 */
export function useDropMusic(game: Game | null, drop: DropHud | null, audio: Settings['audio'], held = false) {
  const jumped = useRef(false)
  const paused = useRef(held)
  const playing = !!drop && !drop.opening && drop.light !== 'red' && drop.stage !== 'landed'
  const volume = audio.muted ? 0 : (audio.master * audio.music) / 10000

  useEffect(() => {
    if (!game) return

    const { riff, drums } = dropTracks()
    const found = () => {
      game.ownMusic = true
    }
    if (riff.readyState >= 3) found()
    riff.addEventListener('canplay', found)
    // Heard from the game itself: the HUD comes a tenth of a second late.
    const off = game.events.on('drop-jumped', () => {
      if (!game.ownMusic) return

      jumped.current = true
      drums.volume = riff.volume
      riff.pause()
      // Pushed out while the menu is open: the drums wait for the return.
      if (!paused.current) void drums.play().catch(() => {})
    })
    return () => {
      off()
      riff.removeEventListener('canplay', found)
      riff.pause()
      drums.pause()
    }
  }, [game])

  useEffect(() => {
    if (!game?.ownMusic) return

    const { riff, drums } = dropTracks()
    paused.current = held

    if (playing) {
      const track = jumped.current ? drums : riff

      if (!held) {
        riff.volume = drums.volume = volume
        void track.play().catch(() => {})
        return
      }

      let step = FADE_STEPS
      const timer = setInterval(() => {
        step--
        track.volume = (volume * step) / FADE_STEPS

        if (step > 0) return

        clearInterval(timer)
        track.pause()
      }, FADE_STEP)
      return () => clearInterval(timer)
    }

    jumped.current = false
    riff.pause()
    drums.pause()
    riff.currentTime = 0
    drums.currentTime = JUMP_AT
  }, [game, playing, held, volume])
}
