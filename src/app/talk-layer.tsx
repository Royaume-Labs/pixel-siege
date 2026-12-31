import type { Settings } from "@/shared/types/settings"
import { ChatBox } from "@/ui/components/chat-box"
import { TalkHints } from "@/ui/components/talk-hints"
import { talkHintOptions, talkHints } from "@/ui/components/talk-hints-keys"
import { VoiceStatus } from "@/ui/components/voice-status"
import { playerName } from "@/ui/hooks/use-chat"
import type { useTalk } from "@/app/use-talk"

export interface TalkLayerProps {
  talk: ReturnType<typeof useTalk>
  settings: Settings
  playing: boolean
  firstKey: (codes: readonly string[]) => string
}

export const TalkLayer = ({ talk, settings, playing, firstKey }: TalkLayerProps) => {
  const { chat, voice } = settings
  const { bindings } = settings.controls
  const hints = talkHints(talkHintOptions(settings, firstKey))
  // Out of the run, a menu holds the left of the screen.
  return (
    <div className={playing ? "chat-layer" : "chat-layer chat-layer--menu"}>
      <VoiceStatus
        state={talk.voice}
        enabled={voice.enabled}
        pushToTalk={voice.mode === "push-to-talk"}
        talkKey={firstKey(bindings["push-to-talk"])}
        toggleKey={firstKey(bindings["toggle-voice"])}
        playerName={playerName}
      />
      {playing && <TalkHints hints={hints} />}
      {chat.enabled && (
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
