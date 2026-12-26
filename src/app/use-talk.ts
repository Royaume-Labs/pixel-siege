import { useEffect, useState } from 'react'
import { CORE_EVENTS, GAME_STATES, type GameState } from '../game/core/constants.ts'
import type { Game } from '../game/core/game.ts'
import type { Session } from '../game/net/session.ts'
import type { Settings } from '../shared/types/settings.ts'
import { useChat } from '../ui/hooks/use-chat.ts'
import { useKey } from '../ui/hooks/use-key.ts'
import { useVoice } from '../ui/hooks/use-voice.ts'

export interface TalkOptions {
  game: Game | null
  /** Session shared with others, `null` alone. */
  online: Session | null
  state: GameState
  settings: Settings
  setSettings: (settings: Settings) => void
}

/** The text and voice chat of a session, and the keys that open them. */
export function useTalk({ game, online, state, settings, setSettings }: TalkOptions) {
  const chat = useChat(online)
  const voice = useVoice(game, online, settings.voice)
  const [typingIn, setTypingIn] = useState<string | null>(null)
  // The chat closes by itself when the screen under it changes.
  if (typingIn && typingIn !== state) setTypingIn(null)
  const chatOpen = !!online && typingIn === state
  const canChat = !!online && settings.chat.enabled

  function toggleVoice() {
    const { voice } = settings
    setSettings({
      ...settings,
      voice: { ...voice, enabled: !voice.enabled },
    })
  }

  function openChat() {
    game!.setTyping(true)
    setTypingIn(game!.state)
  }

  function closeChat() {
    setTypingIn(null)
    game!.setTyping(false)
  }

  // In a run the keys go through the game; the lobby has no run to ask.
  useKey(settings.controls.bindings['open-chat'], canChat && state === GAME_STATES.MENU ? openChat : undefined)
  useKey(settings.controls.bindings['toggle-voice'], online && state === GAME_STATES.MENU ? toggleVoice : undefined)
  // Subscribed on every render: the handlers read the current choices.
  useEffect(() => {
    const stops = [
      game?.events.on(CORE_EVENTS.CHAT_REQUESTED, () => {
        if (canChat) openChat()
      }),
      game?.events.on(CORE_EVENTS.VOICE_TOGGLE_REQUESTED, () => {
        if (online) toggleVoice()
      }),
    ]
    return () => stops.forEach((stop) => stop?.())
  })

  return { chat, voice, chatOpen, closeChat }
}
