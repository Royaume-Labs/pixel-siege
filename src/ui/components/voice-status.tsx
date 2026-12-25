import type { VoiceState } from '../hooks/use-voice.ts'

export interface VoiceStatusProps {
  state: Readonly<VoiceState>
  pushToTalk: boolean
  /** Names of the bound keys. */
  talkKey: string
  toggleKey: string
}

/** What the voice chat is doing, in a corner of the screen. */
export function VoiceStatus({
  state,
  pushToTalk,
  talkKey,
  toggleKey,
}: VoiceStatusProps) {
  const labels = {
    off: `VOCAL COUPÉ (${toggleKey})`,
    starting: 'MICRO…',
    failed: 'MICRO INDISPONIBLE',
    on: state.talking
      ? 'VOUS PARLEZ'
      : pushToTalk
        ? `${talkKey} : PARLER`
        : 'MICRO : PARLEZ',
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
