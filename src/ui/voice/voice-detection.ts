/** Milliseconds the microphone stays open after the voice drops. */
const HOLD_MS = 300

/**
 * Tells whether a player is speaking from the level of their microphone, both
 * 0 to 100. Short pauses between words do not cut the voice.
 */
export const createVoiceDetector = () => {
  let until = 0
  return (level: number, threshold: number, now: number) => {
    // Silence never opens the microphone, even with a threshold of 0.
    if (level > 0 && level >= threshold) until = now + HOLD_MS
    return now < until
  }
}
