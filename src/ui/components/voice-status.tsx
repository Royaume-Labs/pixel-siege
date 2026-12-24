import type { VoiceState } from '../hooks/use-voice.ts'

export interface VoiceStatusProps {
  state: Readonly<VoiceState>
  pushToTalk: boolean
}

/** What the voice chat is doing, in a corner of the screen. */
export function VoiceStatus({ state, pushToTalk }: VoiceStatusProps) {
  const labels = {
    off: 'VOCAL COUPÉ (N)',
    starting: 'MICRO…',
    failed: 'MICRO INDISPONIBLE',
    on: state.talking ? 'VOUS PARLEZ' : pushToTalk ? 'B : PARLER' : 'MICRO',
  }
  return (
    <p
      className={
        state.talking ? 'voice-status voice-status--talking' : 'voice-status'
      }
      role="status"
    >
      {labels[state.status]}
    </p>
  )
}
