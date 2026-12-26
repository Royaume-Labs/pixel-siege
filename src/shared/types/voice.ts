/* What the voice chat reads of the run. */

export interface VoicePosition {
  x: number
  y: number
  z: number
}

export interface VoiceScene {
  /** `null` outside a run: everyone is then heard alike. */
  listener:
    | (VoicePosition & {
        yaw: number
      })
    | null
  /** The other players, by their id in the session. */
  speakers: (VoicePosition & {
    id: number
  })[]
}
