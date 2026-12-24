/* What the voice chat reads of the run, and how a player sets it. */

export interface VoicePosition {
  x: number
  y: number
  z: number
}

export interface VoiceScene {
  /** `null` outside a run: everyone is then heard alike. */
  listener: (VoicePosition & { yaw: number }) | null
  /** The other players, by their id in the session. */
  speakers: (VoicePosition & { id: number })[]
}

export interface VoiceSettings {
  /** Off until the player asks for it: it opens the microphone. */
  enabled: boolean
  mode: 'push-to-talk' | 'open'
  /** Voices of the others, 0 to 100. */
  volume: number
  /** Own microphone, 0 to 200. */
  micGain: number
  /** Metres beyond which a voice is not heard. */
  range: number
}

export interface ChatSettings {
  enabled: boolean
  /** Background of the chat, 0 to 100. */
  opacity: number
  /** Text size, in percent. */
  fontScale: number
}
