import type { Settings } from '../shared/types/settings.ts'
import { ChatBox } from '../ui/components/chat-box.tsx'
import { VoiceStatus } from '../ui/components/voice-status.tsx'
import type { useTalk } from './use-talk.ts'

export interface TalkLayerProps {
  talk: ReturnType<typeof useTalk>
  settings: Settings
  playing: boolean
  firstKey: (codes: readonly string[]) => string
}

export function TalkLayer({ talk, settings, playing, firstKey }: TalkLayerProps) {
  const { bindings } = settings.controls
  // Out of the run, a menu holds the left of the screen.
  return (
    <div className={playing ? 'chat-layer' : 'chat-layer chat-layer--menu'}>
      <VoiceStatus
        state={talk.voice}
        pushToTalk={settings.voice.mode === 'push-to-talk'}
        talkKey={firstKey(bindings['push-to-talk'])}
        toggleKey={firstKey(bindings['toggle-voice'])}
      />
      {settings.chat.enabled && (
        <ChatBox
          lines={talk.chat.lines}
          open={talk.chatOpen}
          maxLength={talk.chat.maxLength}
          settings={settings.chat}
          onSend={talk.chat.send}
          onClose={talk.closeChat}
        />
      )}
    </div>
  )
}
