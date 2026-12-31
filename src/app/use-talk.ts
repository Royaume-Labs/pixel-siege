import { useEffect, useRef, useState } from "react"
import { CORE_EVENTS, GAME_STATES, type GameState } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import type { Session } from "@/game/net/session"
import type { Settings } from "@/shared/types/settings"
import { useChat } from "@/ui/hooks/use-chat"
import { useKey } from "@/ui/hooks/use-key"
import { useVoice } from "@/ui/hooks/use-voice"

export interface TalkOptions {
  game: Game | null
  /** Session shared with others, `null` alone. */
  online: Session | null
  state: GameState
  settings: Settings
  setSettings: (settings: Settings) => void
}

/** The text and voice chat of a session, and the keys that open them. */
export const useTalk = ({ game, online, state, settings, setSettings }: TalkOptions) => {
  const chat = useChat(online)
  const [typingIn, setTypingIn] = useState<string | null>(null)
  // The chat closes by itself when the screen under it changes.
  if (typingIn && typingIn !== state) setTypingIn(null)
  const chatOpen = !!online && typingIn === state
  const canChat = !!online && settings.chat.enabled

  const { bindings } = settings.controls
  const talkKey = bindings["push-to-talk"]
  const toggleKey = bindings["toggle-voice"]

  // The microphone is asked for once a run starts with the voice on, or when the
  // player asks for it: the voice is off until the player turns it on.
  const [opened, setOpened] = useState<{
    session: Session | null
    value: boolean
  }>({ session: null, value: false })
  const voiceOpened = opened.session === online && opened.value
  const [attempt, setAttempt] = useState(0)
  if (online && state === GAME_STATES.PLAYING && !voiceOpened) setOpened({ session: online, value: true })

  const voice = useVoice(game, online, settings.voice, settings.voice.enabled && voiceOpened, attempt)

  const toggleVoice = () => {
    const { voice: current } = settings
    const enabled = !current.enabled
    setSettings({
      ...settings,
      voice: { ...current, enabled },
    })
    if (enabled) setOpened({ session: online, value: true })
  }

  /** Held to talk: it retries a microphone that failed, but never turns the voice on by itself. */
  const openVoice = () => {
    if (voice.status === "refused" || voice.status === "failed") setAttempt(attempt + 1)
    setOpened({ session: online, value: true })
  }

  const openChat = () => {
    game!.setTyping(true)
    setTypingIn(game!.state)
  }

  const closeChat = () => {
    setTypingIn(null)
  }

  // Leaving the chat, by its keys or by the screen under it, gives the keyboard back.
  const wasOpen = useRef(false)
  useEffect(() => {
    if (wasOpen.current && !chatOpen) game?.setTyping(false)
    wasOpen.current = chatOpen
  }, [chatOpen, game])

  // In a run the keys go through the game; the lobby has no run to ask.
  useKey(bindings["open-chat"], canChat && state === GAME_STATES.MENU ? openChat : undefined)
  useKey(toggleKey, online && state === GAME_STATES.MENU ? toggleVoice : undefined)
  const retry = voice.status === "refused" || voice.status === "failed"
  useKey(talkKey, online && (!voiceOpened || retry) ? openVoice : undefined)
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
