import { useEffect, useRef, useState } from 'react'
import { INPUT_ACTIONS } from '../../game/systems/input/input-bindings.ts'
import type { Session } from '../../game/net/session.ts'
import type { VoiceSettings } from '../../shared/types/settings.ts'
import type { VoiceScene } from '../../shared/types/voice.ts'
import { iceServers, openBrowserAudio, type BrowserAudio } from '../voice/browser-audio.ts'
import { spatialize } from '../voice/spatialize.ts'
import { createVoiceDetector } from '../voice/voice-detection.ts'
import { VoiceChat } from '../voice/voice-chat.ts'

/** Milliseconds between two updates of the voices. */
const UPDATE_MS = 50

/** The part of the game the voice chat reads. */
export interface VoiceSource {
  input: { isDown(action: string): boolean }
  voiceScene(): VoiceScene
}

export interface VoiceState {
  /** `off`: cut, or on but not opened yet. `refused`: the browser was not allowed to. */
  status: 'off' | 'starting' | 'on' | 'failed' | 'refused'
  talking: boolean
  /** Seats of the players heard speaking. */
  speakers: number[]
}

/** DOMException name when the player, or the browser, said no to the microphone. */
const REFUSED = ['NotAllowedError', 'PermissionDeniedError', 'SecurityError']

/**
 * Proximity voice chat of a session, open while `active`. `session` is `null`
 * alone; `attempt` asks for the microphone again when it was refused.
 */
export function useVoice(game: VoiceSource | null, session: Session | null, settings: Readonly<VoiceSettings>, active: boolean, attempt = 0): VoiceState {
  const [status, setStatus] = useState<VoiceState['status']>('off')
  const [talking, setTalking] = useState(false)
  const [speakers, setSpeakers] = useState<number[]>([])
  const latest = useRef(settings)
  useEffect(() => {
    latest.current = settings
  }, [settings])

  const { microphone } = settings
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
      const heard = chat!.speaking(threshold)
      setSpeakers((current) => (current.join() === heard.join() ? current : heard))
    }

    setStatus('starting')
    iceServers()
      .then((servers) => openBrowserAudio(microphone ?? '', servers))
      .then((opened) => {
        if (closed) return opened.close()

        audio = opened
        chat = new VoiceChat({ session, ...opened })
        timer = window.setInterval(update, UPDATE_MS)
        setStatus('on')
      })
      .catch((error: unknown) => {
        console.error('Cannot open the voice chat', error)
        if (!closed) setStatus(REFUSED.includes((error as { name?: string }).name ?? '') ? 'refused' : 'failed')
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
      setSpeakers([])
    }
  }, [active, attempt, microphone, game, session])

  return { status, talking, speakers }
}
