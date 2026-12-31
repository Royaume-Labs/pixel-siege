export interface TalkHint {
  keys: string
  label: string
}

export interface TalkHintsOptions {
  chatKey: string
  talkKey: string
  toggleKey: string
  chatEnabled: boolean
  voiceEnabled: boolean
  pushToTalk: boolean
}

/** The hints of a settings object; `firstKey` names the first key of a binding. */
export const talkHintOptions = (
  settings: {
    chat: { enabled: boolean }
    voice: {
      enabled: boolean
      mode: string
    }
    controls: { bindings: Record<string, readonly string[]> }
  },
  firstKey: (codes: readonly string[]) => string,
): TalkHintsOptions => {
  const { bindings } = settings.controls
  return {
    chatKey: firstKey(bindings["open-chat"]),
    talkKey: firstKey(bindings["push-to-talk"]),
    toggleKey: firstKey(bindings["toggle-voice"]),
    chatEnabled: settings.chat.enabled,
    voiceEnabled: settings.voice.enabled,
    pushToTalk: settings.voice.mode === "push-to-talk",
  }
}

/** The keys of the chat and of the voice, from the real bindings. */
export const talkHints = ({ chatKey, talkKey, toggleKey, chatEnabled, voiceEnabled, pushToTalk }: TalkHintsOptions): TalkHint[] => {
  const hints: TalkHint[] = []
  if (chatEnabled) hints.push({ keys: chatKey, label: "Tchat" })
  // Detection of the voice has no key: the voice status says to speak.
  if (voiceEnabled && pushToTalk) hints.push({ keys: talkKey, label: "Parler" })
  if (!voiceEnabled) hints.push({ keys: toggleKey, label: "Vocal" })
  return hints
}
