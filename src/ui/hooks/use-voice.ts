import { useEffect, useRef, useState } from 'react'
import { INPUT_ACTIONS } from '../../game/systems/input/input-bindings.ts'
import type { Session } from '../../game/net/session.ts'
import type { VoiceSettings } from '../../shared/types/settings.ts'
import type { VoiceScene } from '../../shared/types/voice.ts'
import { openBrowserAudio, type BrowserAudio } from '../voice/browser-audio.ts'
import { spatialize } from '../voice/spatialize.ts'
import { createVoiceDetector } from '../voice/voice-detection.ts'
import { VoiceChat } from '../voice/voice-chat.ts'

/** Milliseconds between two updates of the voices. */
const UPDATE_MS = 50

/** The part of the game the voice chat reads. */
export interface VoiceSource {
  input: {
    isDown(action: string): boolean
  }
  voiceScene(): VoiceScene
}

export interface VoiceState {
  status: 'off' | 'starting' | 'on' | 'failed'
  talking: boolean
}

/**
 * Proximity voice chat of a session, open while `settings.enabled`. `session`
 * is `null` alone.
 */
export function useVoice(game: VoiceSource | null, session: Session | null, settings: Readonly<VoiceSettings>): VoiceState {
  const [status, setStatus] = useState<VoiceState['status']>('off')
  const [talking, setTalking] = useState(false)
  const latest = useRef(settings)
  useEffect(() => {
    latest.current = settings
  }, [settings])

  const { enabled: active, microphone } = settings
  useEffect(() => {
    if (!active || !game || !session) return undefined

    let closed = false
    let audio: BrowserAudio | null = null
    let chat: VoiceChat | null = null
    let timer = 0

    const detect = createVoiceDetector()

    function update() {
      const { mode, threshold, micGain, volume, range } = latest.current
      const speaking =
        mode === 'voice-activity'
          ? detect(audio!.level(), threshold, performance.now())
          : game!.input.isDown(INPUT_ACTIONS.PUSH_TO_TALK)
      audio!.speak(speaking, micGain / 100)
      setTalking(speaking)
      const { listener, speakers } = game!.voiceScene()
      chat!.hear((id) => {
        const speaker = speakers.find((speaker) => speaker.id === id)
        const { gain, pan } = spatialize(listener, speaker, range)
        return {
          gain: (gain * volume) / 100,
          pan,
        }
      })
    }

    setStatus('starting')
    openBrowserAudio(microphone)
      .then((opened) => {
        if (closed) return opened.close()

        audio = opened
        chat = new VoiceChat({ session, ...opened })
        timer = window.setInterval(update, UPDATE_MS)
        setStatus('on')
      })
      .catch((error: unknown) => {
        console.error('Cannot open the voice chat', error)
        if (!closed) setStatus('failed')
      })

    return () => {
      closed = true
      window.clearInterval(timer)
      // A lost session cannot carry the goodbye.
      try {
        chat?.dispose()
      } catch (error) {
        console.error('Cannot leave the voice chat', error)
      }

      audio?.close()
      setStatus('off')
      setTalking(false)
    }
  }, [active, microphone, game, session])

  return { status, talking }
}
