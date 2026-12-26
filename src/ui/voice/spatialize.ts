/* How a voice is heard from where the player stands. */
import type { VoicePosition, VoiceScene } from '../../shared/types/voice.ts'

/** Metres within which a voice keeps its full level. */
export const FULL_VOICE_DISTANCE = 4

export interface Heard {
  /** From 0, out of range, to 1. */
  gain: number
  /** From -1, on the left, to 1, on the right. */
  pan: number
}

export function spatialize(listener: VoiceScene['listener'], speaker: VoicePosition | undefined, range: number): Heard {
  // Outside a run, or before the speaker is known to the game.
  if (!listener || !speaker)
    return {
      gain: listener ? 0 : 1,
      pan: 0,
    }

  const x = speaker.x - listener.x
  const z = speaker.z - listener.z
  const distance = Math.hypot(x, speaker.y - listener.y, z)
  const fade = (range - distance) / Math.max(1, range - FULL_VOICE_DISTANCE)
  const flat = Math.hypot(x, z)
  // The right of a player facing `yaw` is (cos yaw, -sin yaw).
  const side = x * Math.cos(listener.yaw) - z * Math.sin(listener.yaw)
  return {
    gain: Math.min(1, Math.max(0, fade)),
    pan: flat > 0 ? side / flat : 0,
  }
}
