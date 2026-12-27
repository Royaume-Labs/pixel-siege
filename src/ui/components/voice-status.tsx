import { voiceStatusLines, type VoiceStatusProps } from './voice-status-lines.ts'

export type { VoiceStatusProps } from './voice-status-lines.ts'

/** What the voice chat is doing, in a corner of the screen. */
export function VoiceStatus(props: VoiceStatusProps) {
  const [status, ...speakers] = voiceStatusLines(props)
  const talking = props.state.talking

  return (
    <div className={talking ? 'voice-status voice-status--talking' : 'voice-status'} role="status">
      <p>{status}</p>
      {speakers.map((line) => (
        <p key={line} className="voice-status__speaker">
          {line}
        </p>
      ))}
    </div>
  )
}
