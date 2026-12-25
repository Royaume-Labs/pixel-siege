import { useEffect, useState } from 'react'
import type { VoiceSettings } from '../../shared/types/settings.ts'
import { BaseSelect } from '../base/select.tsx'
import { createMeter, openMicrophone } from '../voice/browser-audio.ts'
import { Button } from './button.tsx'

/** Milliseconds between two readings of the level. */
const UPDATE_MS = 50

/** Value of the list for the system default, stored as an empty string. */
const DEFAULT_DEVICE = 'default'

export interface MicrophoneSettingsProps {
  settings: Readonly<VoiceSettings>
  onDeviceChange: (name: string) => void
}

/**
 * Asks for the microphone, lets the player pick one and shows what it hears.
 * The microphone is asked for as soon as the voice chat is on, or on demand,
 * and released when this leaves the screen.
 */
export function MicrophoneSettings({
  settings,
  onDeviceChange,
}: MicrophoneSettingsProps) {
  const { enabled, microphone, micGain, mode, threshold } = settings
  const [asked, setAsked] = useState(0)
  const [failed, setFailed] = useState(false)
  const [devices, setDevices] = useState<MediaDeviceInfo[] | null>(null)
  const [level, setLevel] = useState(0)
  const testing = enabled || asked > 0

  useEffect(() => {
    if (!testing) return undefined
    let closed = false
    let close = () => {}
    async function start() {
      const stream = await openMicrophone(microphone)
      const stop = () => stream.getTracks().forEach((track) => track.stop())
      if (closed) return stop()
      const context = new AudioContext()
      void context.resume()
      const read = createMeter(context.createMediaStreamSource(stream))
      const timer = window.setInterval(() => setLevel(read()), UPDATE_MS)
      close = () => {
        window.clearInterval(timer)
        stop()
        void context.close()
      }
      // The names are only given once the microphone is allowed.
      const all = await navigator.mediaDevices.enumerateDevices()
      if (closed) return
      setFailed(false)
      setDevices(all.filter((device) => device.kind === 'audioinput'))
    }
    start().catch((error: unknown) => {
      console.error('Cannot test the microphone', error)
      if (!closed) setFailed(true)
    })
    return () => {
      closed = true
      close()
      setLevel(0)
    }
  }, [testing, microphone, asked])

  if (failed) {
    return (
      <>
        <p className="ui-note" role="alert">
          Micro indisponible. Autorisez-le dans le navigateur (l’adresse du jeu
          doit être en HTTPS), puis réessayez.
        </p>
        <Button onClick={() => setAsked(asked + 1)}>RÉESSAYER</Button>
      </>
    )
  }
  if (!testing) {
    return <Button onClick={() => setAsked(1)}>AUTORISER LE MICRO</Button>
  }
  if (!devices) return <p className="ui-note">Autorisez le micro…</p>

  const items = [
    { value: DEFAULT_DEVICE, label: 'Micro par défaut' },
    ...devices
      // The `default` entry of Chrome repeats the line above.
      .filter(({ deviceId, label }) => label && deviceId !== DEFAULT_DEVICE)
      .map(({ label }) => ({ value: label, label })),
  ]
  // The level as the others get it: after the gain.
  const heard =
    micGain > 0
      ? Math.min(
          100,
          Math.max(0, level + (20 * Math.log10(micGain / 100)) / 0.6),
        )
      : 0
  const passes = mode === 'voice-activity' && heard > 0 && heard >= threshold

  return (
    <>
      <div>
        <span className="ui-note">Micro utilisé</span>
        <BaseSelect
          label="Micro utilisé"
          items={items}
          value={
            items.some((item) => item.value === microphone)
              ? microphone
              : DEFAULT_DEVICE
          }
          onValueChange={(value) =>
            onDeviceChange(
              !value || value === DEFAULT_DEVICE ? '' : (value as string),
            )
          }
        />
      </div>
      <label className="ui-note">
        {passes ? 'Test du micro : votre voix passe' : 'Test du micro : parlez'}
        <meter className="ui-meter" min={0} max={100} value={heard} />
      </label>
    </>
  )
}
